# NBT Decoder - A Pure JavaScript Implementation

## Why This Project Exists

This project started because I refused to use Node.js or any server-side dependencies just to decode NBT (Named Binary Tag) data. While there are excellent NBT libraries available in other programming languages like Python (`nbtlib`), Java (`jNBT`), and even Node.js (`prismarine-nbt`), I wanted a different solution that runs entirely in the browser with zero dependencies (except for pako for gzip decompression).

The main objective of this project its to create a client side NBT decoder that converts unredeable Base64-encoded, gzipped NBT data into a normal format.

---
## How It Works

The decoder reads binary data sequentially using JavaScript's `DataView` API, which allows precise control over reading different data types from an ArrayBuffer. Here's what each function handles:

### Core Data Type Readers

- **`readByte()`**: Reads a single byte (8-bit integer)
- **`readShort()`**: Reads a 16-bit integer
- **`readInt()`**: Reads a 32-bit integer
- **`readLong()`**: Reads a 64-bit integer (split into high/low 32-bit parts due to JavaScript number limitations)
- **`readFloat()`**: Reads a 32-bit floating point number
- **`readDouble()`**: Reads a 64-bit floating point number
- **`readString()`**: Reads a UTF-8 string (prefixed with a short length)

### NBT Tag Types

The `readTag()` function handles all 12 NBT tag types defined in the specification:

| Type ID | Name | Description |
|---------|------|-------------|
| 1 | TAG_Byte | A single byte |
| 2 | TAG_Short | 16-bit integer |
| 3 | TAG_Int | 32-bit integer |
| 4 | TAG_Long | 64-bit integer |
| 5 | TAG_Float | 32-bit float |
| 6 | TAG_Double | 64-bit float |
| 7 | TAG_Byte_Array | Array of bytes |
| 8 | TAG_String | UTF-8 string |
| 9 | TAG_List | List of tags of the same type |
| 10 | TAG_Compound | Collection of named tags |
| 11 | TAG_Int_Array | Array of 32-bit integers |
| 12 | TAG_Long_Array | Array of 64-bit integers |

## Special Handling for 64-bit Integers

JavaScript uses 64-bit floating point numbers for all numeric values, which can only precisely represent integers up to 2^53-1 (Number.MAX_SAFE_INTEGER). Since NBT supports true 64-bit integers, the `readLong()` function includes special handling:

```javascript
function readLong() {
    const high = view.getInt32(offset, false);
    const low = view.getInt32(offset + 4, false);
    offset += 8;

    const value = high * Math.pow(2, 32) + (low >>> 0);

    if (value <= Number.MAX_SAFE_INTEGER && high >= 0) {
        return value;
    }

    return {
        high,
        low: low >>> 0,
        value: value
    };
}
```
---

# Current notes
- There's currently no support for text formatiing `&c` for red `&l` for bold, etc. This is something I may add in the future, but for now it just outputs the raw text without formatting.
- The current decoder it's designed for web browsers for now, but it can be easily implemented in any project with a little bit of tinkering.
# Credits and Resources
This implementation wouldn't have been possible without:
 - [The Minecraft Wiki NBT Format Page](https://minecraft.fandom.com/wiki/NBT_format) - The definitive specification for the NBT format
 - [Pako Library](https://nodeca.github.io/pako/) - For handling gzip decompression in the browser
