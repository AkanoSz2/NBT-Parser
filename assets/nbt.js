const output = document.getElementById('output');
const stats = document.getElementById('stats');
const base64Input = document.getElementById('base64Input');

function parseNBT(data) {
    const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
    let offset = 0;

    function ensure(size) {
        if (offset + size > view.byteLength) {
            throw new Error("Unexpected end of data");
        }
    }

    function readByte() {
        ensure(1);
        return view.getUint8(offset++);
    }

    function readShort() {
        ensure(2);
        const val = view.getInt16(offset, false);
        offset += 2;
        return val;
    }

    function readInt() {
        ensure(4);
        const val = view.getInt32(offset, false);
        offset += 4;
        return val;
    }

    function readLong() {
        ensure(8);
        const high = view.getInt32(offset, false);
        const low = view.getUint32(offset + 4, false);
        offset += 8;
        return (BigInt(high) << 32n) | BigInt(low);
    }

    function readFloat() {
        ensure(4);
        const val = view.getFloat32(offset, false);
        offset += 4;
        return val;
    }

    function readDouble() {
        ensure(8);
        const val = view.getFloat64(offset, false);
        offset += 8;
        return val;
    }

    function readString() {
        const length = readShort();
        if (length < 0) throw new Error("Invalid string length");
        ensure(length);
        const bytes = new Uint8Array(data.buffer, data.byteOffset + offset, length);
        const str = new TextDecoder('utf-8').decode(bytes);
        offset += length;
        return str;
    }

    function readTag(type) {
        switch (type) {
            case 1:
                return readByte();
            case 2:
                return readShort();
            case 3:
                return readInt();
            case 4:
                return readLong();
            case 5:
                return readFloat();
            case 6:
                return readDouble();
            case 7: {
                const length = readInt();
                if (length < 0 || length > 1_000_000) throw new Error("Invalid byte array length");
                ensure(length);
                const bytes = new Uint8Array(data.buffer, data.byteOffset + offset, length);
                offset += length;
                return Array.from(bytes);
            }
            case 8:
                return readString();
            case 9: {
                const elementType = readByte();
                const listLength = readInt();
                if (listLength < 0 || listLength > 1_000_000) throw new Error("Invalid list length");
                const list = [];
                for (let i = 0; i < listLength; i++) {
                    list.push(readTag(elementType));
                }
                return list;
            }
            case 10: {
                const compound = {};
                while (true) {
                    const fieldType = readByte();
                    if (fieldType === 0) break;
                    const fieldName = readString();
                    const fieldValue = readTag(fieldType);
                    compound[fieldName] = fieldValue;
                }
                return compound;
            }
            case 11: {
                const length = readInt();
                if (length < 0 || length > 1_000_000) throw new Error("Invalid int array length");
                const array = [];
                for (let i = 0; i < length; i++) {
                    array.push(readInt());
                }
                return array;
            }
            case 12: {
                const length = readInt();
                if (length < 0 || length > 1_000_000) throw new Error("Invalid long array length");
                const array = [];
                for (let i = 0; i < length; i++) {
                    array.push(readLong());
                }
                return array;
            }
            default:
                throw new Error(`Unknown tag type: ${type}`);
        }
    }

    const rootType = readByte();
    if (rootType === 0) {
        return { value: null, offset };
    }
    const rootName = readString();
    const rootValue = readTag(rootType);

    return {
        name: rootName,
        type: rootType,
        value: rootValue,
        offset
    };
}

function convertBigInt(obj) {
    if (typeof obj === "bigint") return obj.toString();
    if (Array.isArray(obj)) return obj.map(convertBigInt);
    if (obj && typeof obj === "object") {
        const res = {};
        for (const k in obj) res[k] = convertBigInt(obj[k]);
        return res;
    }
    return obj;
}

async function decodeNBT() {
    try {
        const base64string = base64Input.value.trim().replace(/\s/g, '');

        if (!base64string) {
            output.innerHTML = '<span class="error">Please enter a Base64 string</span>';
            stats.innerHTML = '';
            return;
        }

        if (!/^[A-Za-z0-9+/=]+$/.test(base64string)) {
            output.innerHTML = '<span class="error">Invalid Base64 format</span>';
            stats.innerHTML = '';
            return;
        }

        let status = 'Decoding...\n';
        output.innerHTML = status.replace(/\n/g, '<br>');

        const compressed = Uint8Array.from(atob(base64string), c => c.charCodeAt(0));

        status += `Base64 decoded: ${compressed.length} bytes\n`;
        output.innerHTML = status.replace(/\n/g, '<br>');

        let decompressed;
        try {
            decompressed = pako.inflate(compressed);
        } catch {
            decompressed = compressed;
        }

        status += `Decompressed: ${decompressed.length} bytes\n`;
        output.innerHTML = status.replace(/\n/g, '<br>');

        status += 'Parsing NBT...\n';
        output.innerHTML = status.replace(/\n/g, '<br>');

        const result = parseNBT(decompressed);

        const safeResult = convertBigInt(result);

        output.innerHTML = '<pre style="margin:0; padding:0; background:transparent;">' +
            JSON.stringify(safeResult, null, 2) + '</pre>';

        stats.innerHTML = `
            Compressed: ${compressed.length} bytes<br>
            Decompressed: ${decompressed.length} bytes<br>
            Root name: ${result.name || 'unnamed'}<br>
        `;

    } catch (error) {
        output.innerHTML = `<span class="error">Error: ${error.message}</span>`;
        stats.innerHTML = '';
    }
}

function clearOutput() {
    output.innerHTML = '';
    stats.innerHTML = '';
}

window.onload = decodeNBT;