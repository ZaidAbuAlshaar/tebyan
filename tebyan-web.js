(() => {
  var __create = Object.create;
  var __defProp = Object.defineProperty;
  var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
  var __getOwnPropNames = Object.getOwnPropertyNames;
  var __getProtoOf = Object.getPrototypeOf;
  var __hasOwnProp = Object.prototype.hasOwnProperty;
  var __require = /* @__PURE__ */ ((x) => typeof require !== "undefined" ? require : typeof Proxy !== "undefined" ? new Proxy(x, {
    get: (a, b) => (typeof require !== "undefined" ? require : a)[b]
  }) : x)(function(x) {
    if (typeof require !== "undefined") return require.apply(this, arguments);
    throw Error('Dynamic require of "' + x + '" is not supported');
  });
  var __esm = (fn, res) => function __init() {
    return fn && (res = (0, fn[__getOwnPropNames(fn)[0]])(fn = 0)), res;
  };
  var __commonJS = (cb, mod) => function __require2() {
    return mod || (0, cb[__getOwnPropNames(cb)[0]])((mod = { exports: {} }).exports, mod), mod.exports;
  };
  var __copyProps = (to, from, except, desc) => {
    if (from && typeof from === "object" || typeof from === "function") {
      for (let key of __getOwnPropNames(from))
        if (!__hasOwnProp.call(to, key) && key !== except)
          __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
    }
    return to;
  };
  var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
    // If the importer is in node compatibility mode or this is not an ESM
    // file that has been converted to a CommonJS file using a Babel-
    // compatible transform (i.e. "__esModule" has not been set), then set
    // "default" to the CommonJS "module.exports" for node compatibility.
    isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
    mod
  ));

  // web/node_modules/base64-js/index.js
  var require_base64_js = __commonJS({
    "web/node_modules/base64-js/index.js"(exports) {
      "use strict";
      init_globals();
      exports.byteLength = byteLength;
      exports.toByteArray = toByteArray;
      exports.fromByteArray = fromByteArray;
      var lookup = [];
      var revLookup = [];
      var Arr = typeof Uint8Array !== "undefined" ? Uint8Array : Array;
      var code = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
      for (i = 0, len = code.length; i < len; ++i) {
        lookup[i] = code[i];
        revLookup[code.charCodeAt(i)] = i;
      }
      var i;
      var len;
      revLookup["-".charCodeAt(0)] = 62;
      revLookup["_".charCodeAt(0)] = 63;
      function getLens(b64) {
        var len2 = b64.length;
        if (len2 % 4 > 0) {
          throw new Error("Invalid string. Length must be a multiple of 4");
        }
        var validLen = b64.indexOf("=");
        if (validLen === -1) validLen = len2;
        var placeHoldersLen = validLen === len2 ? 0 : 4 - validLen % 4;
        return [validLen, placeHoldersLen];
      }
      function byteLength(b64) {
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function _byteLength(b64, validLen, placeHoldersLen) {
        return (validLen + placeHoldersLen) * 3 / 4 - placeHoldersLen;
      }
      function toByteArray(b64) {
        var tmp;
        var lens = getLens(b64);
        var validLen = lens[0];
        var placeHoldersLen = lens[1];
        var arr = new Arr(_byteLength(b64, validLen, placeHoldersLen));
        var curByte = 0;
        var len2 = placeHoldersLen > 0 ? validLen - 4 : validLen;
        var i2;
        for (i2 = 0; i2 < len2; i2 += 4) {
          tmp = revLookup[b64.charCodeAt(i2)] << 18 | revLookup[b64.charCodeAt(i2 + 1)] << 12 | revLookup[b64.charCodeAt(i2 + 2)] << 6 | revLookup[b64.charCodeAt(i2 + 3)];
          arr[curByte++] = tmp >> 16 & 255;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 2) {
          tmp = revLookup[b64.charCodeAt(i2)] << 2 | revLookup[b64.charCodeAt(i2 + 1)] >> 4;
          arr[curByte++] = tmp & 255;
        }
        if (placeHoldersLen === 1) {
          tmp = revLookup[b64.charCodeAt(i2)] << 10 | revLookup[b64.charCodeAt(i2 + 1)] << 4 | revLookup[b64.charCodeAt(i2 + 2)] >> 2;
          arr[curByte++] = tmp >> 8 & 255;
          arr[curByte++] = tmp & 255;
        }
        return arr;
      }
      function tripletToBase64(num) {
        return lookup[num >> 18 & 63] + lookup[num >> 12 & 63] + lookup[num >> 6 & 63] + lookup[num & 63];
      }
      function encodeChunk(uint8, start, end) {
        var tmp;
        var output = [];
        for (var i2 = start; i2 < end; i2 += 3) {
          tmp = (uint8[i2] << 16 & 16711680) + (uint8[i2 + 1] << 8 & 65280) + (uint8[i2 + 2] & 255);
          output.push(tripletToBase64(tmp));
        }
        return output.join("");
      }
      function fromByteArray(uint8) {
        var tmp;
        var len2 = uint8.length;
        var extraBytes = len2 % 3;
        var parts = [];
        var maxChunkLength = 16383;
        for (var i2 = 0, len22 = len2 - extraBytes; i2 < len22; i2 += maxChunkLength) {
          parts.push(encodeChunk(uint8, i2, i2 + maxChunkLength > len22 ? len22 : i2 + maxChunkLength));
        }
        if (extraBytes === 1) {
          tmp = uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 2] + lookup[tmp << 4 & 63] + "=="
          );
        } else if (extraBytes === 2) {
          tmp = (uint8[len2 - 2] << 8) + uint8[len2 - 1];
          parts.push(
            lookup[tmp >> 10] + lookup[tmp >> 4 & 63] + lookup[tmp << 2 & 63] + "="
          );
        }
        return parts.join("");
      }
    }
  });

  // web/node_modules/ieee754/index.js
  var require_ieee754 = __commonJS({
    "web/node_modules/ieee754/index.js"(exports) {
      init_globals();
      exports.read = function(buffer, offset, isLE, mLen, nBytes) {
        var e, m;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var nBits = -7;
        var i = isLE ? nBytes - 1 : 0;
        var d = isLE ? -1 : 1;
        var s = buffer[offset + i];
        i += d;
        e = s & (1 << -nBits) - 1;
        s >>= -nBits;
        nBits += eLen;
        for (; nBits > 0; e = e * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        m = e & (1 << -nBits) - 1;
        e >>= -nBits;
        nBits += mLen;
        for (; nBits > 0; m = m * 256 + buffer[offset + i], i += d, nBits -= 8) {
        }
        if (e === 0) {
          e = 1 - eBias;
        } else if (e === eMax) {
          return m ? NaN : (s ? -1 : 1) * Infinity;
        } else {
          m = m + Math.pow(2, mLen);
          e = e - eBias;
        }
        return (s ? -1 : 1) * m * Math.pow(2, e - mLen);
      };
      exports.write = function(buffer, value, offset, isLE, mLen, nBytes) {
        var e, m, c;
        var eLen = nBytes * 8 - mLen - 1;
        var eMax = (1 << eLen) - 1;
        var eBias = eMax >> 1;
        var rt = mLen === 23 ? Math.pow(2, -24) - Math.pow(2, -77) : 0;
        var i = isLE ? 0 : nBytes - 1;
        var d = isLE ? 1 : -1;
        var s = value < 0 || value === 0 && 1 / value < 0 ? 1 : 0;
        value = Math.abs(value);
        if (isNaN(value) || value === Infinity) {
          m = isNaN(value) ? 1 : 0;
          e = eMax;
        } else {
          e = Math.floor(Math.log(value) / Math.LN2);
          if (value * (c = Math.pow(2, -e)) < 1) {
            e--;
            c *= 2;
          }
          if (e + eBias >= 1) {
            value += rt / c;
          } else {
            value += rt * Math.pow(2, 1 - eBias);
          }
          if (value * c >= 2) {
            e++;
            c /= 2;
          }
          if (e + eBias >= eMax) {
            m = 0;
            e = eMax;
          } else if (e + eBias >= 1) {
            m = (value * c - 1) * Math.pow(2, mLen);
            e = e + eBias;
          } else {
            m = value * Math.pow(2, eBias - 1) * Math.pow(2, mLen);
            e = 0;
          }
        }
        for (; mLen >= 8; buffer[offset + i] = m & 255, i += d, m /= 256, mLen -= 8) {
        }
        e = e << mLen | m;
        eLen += mLen;
        for (; eLen > 0; buffer[offset + i] = e & 255, i += d, e /= 256, eLen -= 8) {
        }
        buffer[offset + i - d] |= s * 128;
      };
    }
  });

  // web/node_modules/buffer/index.js
  var require_buffer = __commonJS({
    "web/node_modules/buffer/index.js"(exports) {
      "use strict";
      init_globals();
      var base64 = require_base64_js();
      var ieee754 = require_ieee754();
      var customInspectSymbol = typeof Symbol === "function" && typeof Symbol["for"] === "function" ? Symbol["for"]("nodejs.util.inspect.custom") : null;
      exports.Buffer = Buffer3;
      exports.SlowBuffer = SlowBuffer;
      exports.INSPECT_MAX_BYTES = 50;
      var K_MAX_LENGTH = 2147483647;
      exports.kMaxLength = K_MAX_LENGTH;
      Buffer3.TYPED_ARRAY_SUPPORT = typedArraySupport();
      if (!Buffer3.TYPED_ARRAY_SUPPORT && typeof console !== "undefined" && typeof console.error === "function") {
        console.error(
          "This browser lacks typed array (Uint8Array) support which is required by `buffer` v5.x. Use `buffer` v4.x if you require old browser support."
        );
      }
      function typedArraySupport() {
        try {
          const arr = new Uint8Array(1);
          const proto = { foo: function() {
            return 42;
          } };
          Object.setPrototypeOf(proto, Uint8Array.prototype);
          Object.setPrototypeOf(arr, proto);
          return arr.foo() === 42;
        } catch (e) {
          return false;
        }
      }
      Object.defineProperty(Buffer3.prototype, "parent", {
        enumerable: true,
        get: function() {
          if (!Buffer3.isBuffer(this)) return void 0;
          return this.buffer;
        }
      });
      Object.defineProperty(Buffer3.prototype, "offset", {
        enumerable: true,
        get: function() {
          if (!Buffer3.isBuffer(this)) return void 0;
          return this.byteOffset;
        }
      });
      function createBuffer(length) {
        if (length > K_MAX_LENGTH) {
          throw new RangeError('The value "' + length + '" is invalid for option "size"');
        }
        const buf = new Uint8Array(length);
        Object.setPrototypeOf(buf, Buffer3.prototype);
        return buf;
      }
      function Buffer3(arg, encodingOrOffset, length) {
        if (typeof arg === "number") {
          if (typeof encodingOrOffset === "string") {
            throw new TypeError(
              'The "string" argument must be of type string. Received type number'
            );
          }
          return allocUnsafe(arg);
        }
        return from(arg, encodingOrOffset, length);
      }
      Buffer3.poolSize = 8192;
      function from(value, encodingOrOffset, length) {
        if (typeof value === "string") {
          return fromString(value, encodingOrOffset);
        }
        if (ArrayBuffer.isView(value)) {
          return fromArrayView(value);
        }
        if (value == null) {
          throw new TypeError(
            "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
          );
        }
        if (isInstance(value, ArrayBuffer) || value && isInstance(value.buffer, ArrayBuffer)) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof SharedArrayBuffer !== "undefined" && (isInstance(value, SharedArrayBuffer) || value && isInstance(value.buffer, SharedArrayBuffer))) {
          return fromArrayBuffer(value, encodingOrOffset, length);
        }
        if (typeof value === "number") {
          throw new TypeError(
            'The "value" argument must not be of type number. Received type number'
          );
        }
        const valueOf = value.valueOf && value.valueOf();
        if (valueOf != null && valueOf !== value) {
          return Buffer3.from(valueOf, encodingOrOffset, length);
        }
        const b = fromObject(value);
        if (b) return b;
        if (typeof Symbol !== "undefined" && Symbol.toPrimitive != null && typeof value[Symbol.toPrimitive] === "function") {
          return Buffer3.from(value[Symbol.toPrimitive]("string"), encodingOrOffset, length);
        }
        throw new TypeError(
          "The first argument must be one of type string, Buffer, ArrayBuffer, Array, or Array-like Object. Received type " + typeof value
        );
      }
      Buffer3.from = function(value, encodingOrOffset, length) {
        return from(value, encodingOrOffset, length);
      };
      Object.setPrototypeOf(Buffer3.prototype, Uint8Array.prototype);
      Object.setPrototypeOf(Buffer3, Uint8Array);
      function assertSize(size) {
        if (typeof size !== "number") {
          throw new TypeError('"size" argument must be of type number');
        } else if (size < 0) {
          throw new RangeError('The value "' + size + '" is invalid for option "size"');
        }
      }
      function alloc(size, fill, encoding) {
        assertSize(size);
        if (size <= 0) {
          return createBuffer(size);
        }
        if (fill !== void 0) {
          return typeof encoding === "string" ? createBuffer(size).fill(fill, encoding) : createBuffer(size).fill(fill);
        }
        return createBuffer(size);
      }
      Buffer3.alloc = function(size, fill, encoding) {
        return alloc(size, fill, encoding);
      };
      function allocUnsafe(size) {
        assertSize(size);
        return createBuffer(size < 0 ? 0 : checked(size) | 0);
      }
      Buffer3.allocUnsafe = function(size) {
        return allocUnsafe(size);
      };
      Buffer3.allocUnsafeSlow = function(size) {
        return allocUnsafe(size);
      };
      function fromString(string, encoding) {
        if (typeof encoding !== "string" || encoding === "") {
          encoding = "utf8";
        }
        if (!Buffer3.isEncoding(encoding)) {
          throw new TypeError("Unknown encoding: " + encoding);
        }
        const length = byteLength(string, encoding) | 0;
        let buf = createBuffer(length);
        const actual = buf.write(string, encoding);
        if (actual !== length) {
          buf = buf.slice(0, actual);
        }
        return buf;
      }
      function fromArrayLike(array) {
        const length = array.length < 0 ? 0 : checked(array.length) | 0;
        const buf = createBuffer(length);
        for (let i = 0; i < length; i += 1) {
          buf[i] = array[i] & 255;
        }
        return buf;
      }
      function fromArrayView(arrayView) {
        if (isInstance(arrayView, Uint8Array)) {
          const copy = new Uint8Array(arrayView);
          return fromArrayBuffer(copy.buffer, copy.byteOffset, copy.byteLength);
        }
        return fromArrayLike(arrayView);
      }
      function fromArrayBuffer(array, byteOffset, length) {
        if (byteOffset < 0 || array.byteLength < byteOffset) {
          throw new RangeError('"offset" is outside of buffer bounds');
        }
        if (array.byteLength < byteOffset + (length || 0)) {
          throw new RangeError('"length" is outside of buffer bounds');
        }
        let buf;
        if (byteOffset === void 0 && length === void 0) {
          buf = new Uint8Array(array);
        } else if (length === void 0) {
          buf = new Uint8Array(array, byteOffset);
        } else {
          buf = new Uint8Array(array, byteOffset, length);
        }
        Object.setPrototypeOf(buf, Buffer3.prototype);
        return buf;
      }
      function fromObject(obj) {
        if (Buffer3.isBuffer(obj)) {
          const len = checked(obj.length) | 0;
          const buf = createBuffer(len);
          if (buf.length === 0) {
            return buf;
          }
          obj.copy(buf, 0, 0, len);
          return buf;
        }
        if (obj.length !== void 0) {
          if (typeof obj.length !== "number" || numberIsNaN(obj.length)) {
            return createBuffer(0);
          }
          return fromArrayLike(obj);
        }
        if (obj.type === "Buffer" && Array.isArray(obj.data)) {
          return fromArrayLike(obj.data);
        }
      }
      function checked(length) {
        if (length >= K_MAX_LENGTH) {
          throw new RangeError("Attempt to allocate Buffer larger than maximum size: 0x" + K_MAX_LENGTH.toString(16) + " bytes");
        }
        return length | 0;
      }
      function SlowBuffer(length) {
        if (+length != length) {
          length = 0;
        }
        return Buffer3.alloc(+length);
      }
      Buffer3.isBuffer = function isBuffer(b) {
        return b != null && b._isBuffer === true && b !== Buffer3.prototype;
      };
      Buffer3.compare = function compare(a, b) {
        if (isInstance(a, Uint8Array)) a = Buffer3.from(a, a.offset, a.byteLength);
        if (isInstance(b, Uint8Array)) b = Buffer3.from(b, b.offset, b.byteLength);
        if (!Buffer3.isBuffer(a) || !Buffer3.isBuffer(b)) {
          throw new TypeError(
            'The "buf1", "buf2" arguments must be one of type Buffer or Uint8Array'
          );
        }
        if (a === b) return 0;
        let x = a.length;
        let y = b.length;
        for (let i = 0, len = Math.min(x, y); i < len; ++i) {
          if (a[i] !== b[i]) {
            x = a[i];
            y = b[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      Buffer3.isEncoding = function isEncoding(encoding) {
        switch (String(encoding).toLowerCase()) {
          case "hex":
          case "utf8":
          case "utf-8":
          case "ascii":
          case "latin1":
          case "binary":
          case "base64":
          case "ucs2":
          case "ucs-2":
          case "utf16le":
          case "utf-16le":
            return true;
          default:
            return false;
        }
      };
      Buffer3.concat = function concat(list, length) {
        if (!Array.isArray(list)) {
          throw new TypeError('"list" argument must be an Array of Buffers');
        }
        if (list.length === 0) {
          return Buffer3.alloc(0);
        }
        let i;
        if (length === void 0) {
          length = 0;
          for (i = 0; i < list.length; ++i) {
            length += list[i].length;
          }
        }
        const buffer = Buffer3.allocUnsafe(length);
        let pos = 0;
        for (i = 0; i < list.length; ++i) {
          let buf = list[i];
          if (isInstance(buf, Uint8Array)) {
            if (pos + buf.length > buffer.length) {
              if (!Buffer3.isBuffer(buf)) buf = Buffer3.from(buf);
              buf.copy(buffer, pos);
            } else {
              Uint8Array.prototype.set.call(
                buffer,
                buf,
                pos
              );
            }
          } else if (!Buffer3.isBuffer(buf)) {
            throw new TypeError('"list" argument must be an Array of Buffers');
          } else {
            buf.copy(buffer, pos);
          }
          pos += buf.length;
        }
        return buffer;
      };
      function byteLength(string, encoding) {
        if (Buffer3.isBuffer(string)) {
          return string.length;
        }
        if (ArrayBuffer.isView(string) || isInstance(string, ArrayBuffer)) {
          return string.byteLength;
        }
        if (typeof string !== "string") {
          throw new TypeError(
            'The "string" argument must be one of type string, Buffer, or ArrayBuffer. Received type ' + typeof string
          );
        }
        const len = string.length;
        const mustMatch = arguments.length > 2 && arguments[2] === true;
        if (!mustMatch && len === 0) return 0;
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "ascii":
            case "latin1":
            case "binary":
              return len;
            case "utf8":
            case "utf-8":
              return utf8ToBytes(string).length;
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return len * 2;
            case "hex":
              return len >>> 1;
            case "base64":
              return base64ToBytes(string).length;
            default:
              if (loweredCase) {
                return mustMatch ? -1 : utf8ToBytes(string).length;
              }
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer3.byteLength = byteLength;
      function slowToString(encoding, start, end) {
        let loweredCase = false;
        if (start === void 0 || start < 0) {
          start = 0;
        }
        if (start > this.length) {
          return "";
        }
        if (end === void 0 || end > this.length) {
          end = this.length;
        }
        if (end <= 0) {
          return "";
        }
        end >>>= 0;
        start >>>= 0;
        if (end <= start) {
          return "";
        }
        if (!encoding) encoding = "utf8";
        while (true) {
          switch (encoding) {
            case "hex":
              return hexSlice(this, start, end);
            case "utf8":
            case "utf-8":
              return utf8Slice(this, start, end);
            case "ascii":
              return asciiSlice(this, start, end);
            case "latin1":
            case "binary":
              return latin1Slice(this, start, end);
            case "base64":
              return base64Slice(this, start, end);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return utf16leSlice(this, start, end);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = (encoding + "").toLowerCase();
              loweredCase = true;
          }
        }
      }
      Buffer3.prototype._isBuffer = true;
      function swap(b, n, m) {
        const i = b[n];
        b[n] = b[m];
        b[m] = i;
      }
      Buffer3.prototype.swap16 = function swap16() {
        const len = this.length;
        if (len % 2 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 16-bits");
        }
        for (let i = 0; i < len; i += 2) {
          swap(this, i, i + 1);
        }
        return this;
      };
      Buffer3.prototype.swap32 = function swap32() {
        const len = this.length;
        if (len % 4 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 32-bits");
        }
        for (let i = 0; i < len; i += 4) {
          swap(this, i, i + 3);
          swap(this, i + 1, i + 2);
        }
        return this;
      };
      Buffer3.prototype.swap64 = function swap64() {
        const len = this.length;
        if (len % 8 !== 0) {
          throw new RangeError("Buffer size must be a multiple of 64-bits");
        }
        for (let i = 0; i < len; i += 8) {
          swap(this, i, i + 7);
          swap(this, i + 1, i + 6);
          swap(this, i + 2, i + 5);
          swap(this, i + 3, i + 4);
        }
        return this;
      };
      Buffer3.prototype.toString = function toString() {
        const length = this.length;
        if (length === 0) return "";
        if (arguments.length === 0) return utf8Slice(this, 0, length);
        return slowToString.apply(this, arguments);
      };
      Buffer3.prototype.toLocaleString = Buffer3.prototype.toString;
      Buffer3.prototype.equals = function equals(b) {
        if (!Buffer3.isBuffer(b)) throw new TypeError("Argument must be a Buffer");
        if (this === b) return true;
        return Buffer3.compare(this, b) === 0;
      };
      Buffer3.prototype.inspect = function inspect() {
        let str = "";
        const max = exports.INSPECT_MAX_BYTES;
        str = this.toString("hex", 0, max).replace(/(.{2})/g, "$1 ").trim();
        if (this.length > max) str += " ... ";
        return "<Buffer " + str + ">";
      };
      if (customInspectSymbol) {
        Buffer3.prototype[customInspectSymbol] = Buffer3.prototype.inspect;
      }
      Buffer3.prototype.compare = function compare(target, start, end, thisStart, thisEnd) {
        if (isInstance(target, Uint8Array)) {
          target = Buffer3.from(target, target.offset, target.byteLength);
        }
        if (!Buffer3.isBuffer(target)) {
          throw new TypeError(
            'The "target" argument must be one of type Buffer or Uint8Array. Received type ' + typeof target
          );
        }
        if (start === void 0) {
          start = 0;
        }
        if (end === void 0) {
          end = target ? target.length : 0;
        }
        if (thisStart === void 0) {
          thisStart = 0;
        }
        if (thisEnd === void 0) {
          thisEnd = this.length;
        }
        if (start < 0 || end > target.length || thisStart < 0 || thisEnd > this.length) {
          throw new RangeError("out of range index");
        }
        if (thisStart >= thisEnd && start >= end) {
          return 0;
        }
        if (thisStart >= thisEnd) {
          return -1;
        }
        if (start >= end) {
          return 1;
        }
        start >>>= 0;
        end >>>= 0;
        thisStart >>>= 0;
        thisEnd >>>= 0;
        if (this === target) return 0;
        let x = thisEnd - thisStart;
        let y = end - start;
        const len = Math.min(x, y);
        const thisCopy = this.slice(thisStart, thisEnd);
        const targetCopy = target.slice(start, end);
        for (let i = 0; i < len; ++i) {
          if (thisCopy[i] !== targetCopy[i]) {
            x = thisCopy[i];
            y = targetCopy[i];
            break;
          }
        }
        if (x < y) return -1;
        if (y < x) return 1;
        return 0;
      };
      function bidirectionalIndexOf(buffer, val, byteOffset, encoding, dir) {
        if (buffer.length === 0) return -1;
        if (typeof byteOffset === "string") {
          encoding = byteOffset;
          byteOffset = 0;
        } else if (byteOffset > 2147483647) {
          byteOffset = 2147483647;
        } else if (byteOffset < -2147483648) {
          byteOffset = -2147483648;
        }
        byteOffset = +byteOffset;
        if (numberIsNaN(byteOffset)) {
          byteOffset = dir ? 0 : buffer.length - 1;
        }
        if (byteOffset < 0) byteOffset = buffer.length + byteOffset;
        if (byteOffset >= buffer.length) {
          if (dir) return -1;
          else byteOffset = buffer.length - 1;
        } else if (byteOffset < 0) {
          if (dir) byteOffset = 0;
          else return -1;
        }
        if (typeof val === "string") {
          val = Buffer3.from(val, encoding);
        }
        if (Buffer3.isBuffer(val)) {
          if (val.length === 0) {
            return -1;
          }
          return arrayIndexOf(buffer, val, byteOffset, encoding, dir);
        } else if (typeof val === "number") {
          val = val & 255;
          if (typeof Uint8Array.prototype.indexOf === "function") {
            if (dir) {
              return Uint8Array.prototype.indexOf.call(buffer, val, byteOffset);
            } else {
              return Uint8Array.prototype.lastIndexOf.call(buffer, val, byteOffset);
            }
          }
          return arrayIndexOf(buffer, [val], byteOffset, encoding, dir);
        }
        throw new TypeError("val must be string, number or Buffer");
      }
      function arrayIndexOf(arr, val, byteOffset, encoding, dir) {
        let indexSize = 1;
        let arrLength = arr.length;
        let valLength = val.length;
        if (encoding !== void 0) {
          encoding = String(encoding).toLowerCase();
          if (encoding === "ucs2" || encoding === "ucs-2" || encoding === "utf16le" || encoding === "utf-16le") {
            if (arr.length < 2 || val.length < 2) {
              return -1;
            }
            indexSize = 2;
            arrLength /= 2;
            valLength /= 2;
            byteOffset /= 2;
          }
        }
        function read(buf, i2) {
          if (indexSize === 1) {
            return buf[i2];
          } else {
            return buf.readUInt16BE(i2 * indexSize);
          }
        }
        let i;
        if (dir) {
          let foundIndex = -1;
          for (i = byteOffset; i < arrLength; i++) {
            if (read(arr, i) === read(val, foundIndex === -1 ? 0 : i - foundIndex)) {
              if (foundIndex === -1) foundIndex = i;
              if (i - foundIndex + 1 === valLength) return foundIndex * indexSize;
            } else {
              if (foundIndex !== -1) i -= i - foundIndex;
              foundIndex = -1;
            }
          }
        } else {
          if (byteOffset + valLength > arrLength) byteOffset = arrLength - valLength;
          for (i = byteOffset; i >= 0; i--) {
            let found = true;
            for (let j = 0; j < valLength; j++) {
              if (read(arr, i + j) !== read(val, j)) {
                found = false;
                break;
              }
            }
            if (found) return i;
          }
        }
        return -1;
      }
      Buffer3.prototype.includes = function includes(val, byteOffset, encoding) {
        return this.indexOf(val, byteOffset, encoding) !== -1;
      };
      Buffer3.prototype.indexOf = function indexOf(val, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val, byteOffset, encoding, true);
      };
      Buffer3.prototype.lastIndexOf = function lastIndexOf(val, byteOffset, encoding) {
        return bidirectionalIndexOf(this, val, byteOffset, encoding, false);
      };
      function hexWrite(buf, string, offset, length) {
        offset = Number(offset) || 0;
        const remaining = buf.length - offset;
        if (!length) {
          length = remaining;
        } else {
          length = Number(length);
          if (length > remaining) {
            length = remaining;
          }
        }
        const strLen = string.length;
        if (length > strLen / 2) {
          length = strLen / 2;
        }
        let i;
        for (i = 0; i < length; ++i) {
          const parsed = parseInt(string.substr(i * 2, 2), 16);
          if (numberIsNaN(parsed)) return i;
          buf[offset + i] = parsed;
        }
        return i;
      }
      function utf8Write(buf, string, offset, length) {
        return blitBuffer(utf8ToBytes(string, buf.length - offset), buf, offset, length);
      }
      function asciiWrite(buf, string, offset, length) {
        return blitBuffer(asciiToBytes(string), buf, offset, length);
      }
      function base64Write(buf, string, offset, length) {
        return blitBuffer(base64ToBytes(string), buf, offset, length);
      }
      function ucs2Write(buf, string, offset, length) {
        return blitBuffer(utf16leToBytes(string, buf.length - offset), buf, offset, length);
      }
      Buffer3.prototype.write = function write(string, offset, length, encoding) {
        if (offset === void 0) {
          encoding = "utf8";
          length = this.length;
          offset = 0;
        } else if (length === void 0 && typeof offset === "string") {
          encoding = offset;
          length = this.length;
          offset = 0;
        } else if (isFinite(offset)) {
          offset = offset >>> 0;
          if (isFinite(length)) {
            length = length >>> 0;
            if (encoding === void 0) encoding = "utf8";
          } else {
            encoding = length;
            length = void 0;
          }
        } else {
          throw new Error(
            "Buffer.write(string, encoding, offset[, length]) is no longer supported"
          );
        }
        const remaining = this.length - offset;
        if (length === void 0 || length > remaining) length = remaining;
        if (string.length > 0 && (length < 0 || offset < 0) || offset > this.length) {
          throw new RangeError("Attempt to write outside buffer bounds");
        }
        if (!encoding) encoding = "utf8";
        let loweredCase = false;
        for (; ; ) {
          switch (encoding) {
            case "hex":
              return hexWrite(this, string, offset, length);
            case "utf8":
            case "utf-8":
              return utf8Write(this, string, offset, length);
            case "ascii":
            case "latin1":
            case "binary":
              return asciiWrite(this, string, offset, length);
            case "base64":
              return base64Write(this, string, offset, length);
            case "ucs2":
            case "ucs-2":
            case "utf16le":
            case "utf-16le":
              return ucs2Write(this, string, offset, length);
            default:
              if (loweredCase) throw new TypeError("Unknown encoding: " + encoding);
              encoding = ("" + encoding).toLowerCase();
              loweredCase = true;
          }
        }
      };
      Buffer3.prototype.toJSON = function toJSON() {
        return {
          type: "Buffer",
          data: Array.prototype.slice.call(this._arr || this, 0)
        };
      };
      function base64Slice(buf, start, end) {
        if (start === 0 && end === buf.length) {
          return base64.fromByteArray(buf);
        } else {
          return base64.fromByteArray(buf.slice(start, end));
        }
      }
      function utf8Slice(buf, start, end) {
        end = Math.min(buf.length, end);
        const res = [];
        let i = start;
        while (i < end) {
          const firstByte = buf[i];
          let codePoint = null;
          let bytesPerSequence = firstByte > 239 ? 4 : firstByte > 223 ? 3 : firstByte > 191 ? 2 : 1;
          if (i + bytesPerSequence <= end) {
            let secondByte, thirdByte, fourthByte, tempCodePoint;
            switch (bytesPerSequence) {
              case 1:
                if (firstByte < 128) {
                  codePoint = firstByte;
                }
                break;
              case 2:
                secondByte = buf[i + 1];
                if ((secondByte & 192) === 128) {
                  tempCodePoint = (firstByte & 31) << 6 | secondByte & 63;
                  if (tempCodePoint > 127) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 3:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 12 | (secondByte & 63) << 6 | thirdByte & 63;
                  if (tempCodePoint > 2047 && (tempCodePoint < 55296 || tempCodePoint > 57343)) {
                    codePoint = tempCodePoint;
                  }
                }
                break;
              case 4:
                secondByte = buf[i + 1];
                thirdByte = buf[i + 2];
                fourthByte = buf[i + 3];
                if ((secondByte & 192) === 128 && (thirdByte & 192) === 128 && (fourthByte & 192) === 128) {
                  tempCodePoint = (firstByte & 15) << 18 | (secondByte & 63) << 12 | (thirdByte & 63) << 6 | fourthByte & 63;
                  if (tempCodePoint > 65535 && tempCodePoint < 1114112) {
                    codePoint = tempCodePoint;
                  }
                }
            }
          }
          if (codePoint === null) {
            codePoint = 65533;
            bytesPerSequence = 1;
          } else if (codePoint > 65535) {
            codePoint -= 65536;
            res.push(codePoint >>> 10 & 1023 | 55296);
            codePoint = 56320 | codePoint & 1023;
          }
          res.push(codePoint);
          i += bytesPerSequence;
        }
        return decodeCodePointsArray(res);
      }
      var MAX_ARGUMENTS_LENGTH = 4096;
      function decodeCodePointsArray(codePoints) {
        const len = codePoints.length;
        if (len <= MAX_ARGUMENTS_LENGTH) {
          return String.fromCharCode.apply(String, codePoints);
        }
        let res = "";
        let i = 0;
        while (i < len) {
          res += String.fromCharCode.apply(
            String,
            codePoints.slice(i, i += MAX_ARGUMENTS_LENGTH)
          );
        }
        return res;
      }
      function asciiSlice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i] & 127);
        }
        return ret;
      }
      function latin1Slice(buf, start, end) {
        let ret = "";
        end = Math.min(buf.length, end);
        for (let i = start; i < end; ++i) {
          ret += String.fromCharCode(buf[i]);
        }
        return ret;
      }
      function hexSlice(buf, start, end) {
        const len = buf.length;
        if (!start || start < 0) start = 0;
        if (!end || end < 0 || end > len) end = len;
        let out = "";
        for (let i = start; i < end; ++i) {
          out += hexSliceLookupTable[buf[i]];
        }
        return out;
      }
      function utf16leSlice(buf, start, end) {
        const bytes2 = buf.slice(start, end);
        let res = "";
        for (let i = 0; i < bytes2.length - 1; i += 2) {
          res += String.fromCharCode(bytes2[i] + bytes2[i + 1] * 256);
        }
        return res;
      }
      Buffer3.prototype.slice = function slice(start, end) {
        const len = this.length;
        start = ~~start;
        end = end === void 0 ? len : ~~end;
        if (start < 0) {
          start += len;
          if (start < 0) start = 0;
        } else if (start > len) {
          start = len;
        }
        if (end < 0) {
          end += len;
          if (end < 0) end = 0;
        } else if (end > len) {
          end = len;
        }
        if (end < start) end = start;
        const newBuf = this.subarray(start, end);
        Object.setPrototypeOf(newBuf, Buffer3.prototype);
        return newBuf;
      };
      function checkOffset(offset, ext, length) {
        if (offset % 1 !== 0 || offset < 0) throw new RangeError("offset is not uint");
        if (offset + ext > length) throw new RangeError("Trying to access beyond buffer length");
      }
      Buffer3.prototype.readUintLE = Buffer3.prototype.readUIntLE = function readUIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val += this[offset + i] * mul;
        }
        return val;
      };
      Buffer3.prototype.readUintBE = Buffer3.prototype.readUIntBE = function readUIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          checkOffset(offset, byteLength2, this.length);
        }
        let val = this[offset + --byteLength2];
        let mul = 1;
        while (byteLength2 > 0 && (mul *= 256)) {
          val += this[offset + --byteLength2] * mul;
        }
        return val;
      };
      Buffer3.prototype.readUint8 = Buffer3.prototype.readUInt8 = function readUInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        return this[offset];
      };
      Buffer3.prototype.readUint16LE = Buffer3.prototype.readUInt16LE = function readUInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] | this[offset + 1] << 8;
      };
      Buffer3.prototype.readUint16BE = Buffer3.prototype.readUInt16BE = function readUInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        return this[offset] << 8 | this[offset + 1];
      };
      Buffer3.prototype.readUint32LE = Buffer3.prototype.readUInt32LE = function readUInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return (this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16) + this[offset + 3] * 16777216;
      };
      Buffer3.prototype.readUint32BE = Buffer3.prototype.readUInt32BE = function readUInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] * 16777216 + (this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3]);
      };
      Buffer3.prototype.readBigUInt64LE = defineBigIntMethod(function readBigUInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const lo = first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24;
        const hi = this[++offset] + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + last * 2 ** 24;
        return BigInt(lo) + (BigInt(hi) << BigInt(32));
      });
      Buffer3.prototype.readBigUInt64BE = defineBigIntMethod(function readBigUInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const hi = first * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        const lo = this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last;
        return (BigInt(hi) << BigInt(32)) + BigInt(lo);
      });
      Buffer3.prototype.readIntLE = function readIntLE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let val = this[offset];
        let mul = 1;
        let i = 0;
        while (++i < byteLength2 && (mul *= 256)) {
          val += this[offset + i] * mul;
        }
        mul *= 128;
        if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
        return val;
      };
      Buffer3.prototype.readIntBE = function readIntBE(offset, byteLength2, noAssert) {
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) checkOffset(offset, byteLength2, this.length);
        let i = byteLength2;
        let mul = 1;
        let val = this[offset + --i];
        while (i > 0 && (mul *= 256)) {
          val += this[offset + --i] * mul;
        }
        mul *= 128;
        if (val >= mul) val -= Math.pow(2, 8 * byteLength2);
        return val;
      };
      Buffer3.prototype.readInt8 = function readInt8(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 1, this.length);
        if (!(this[offset] & 128)) return this[offset];
        return (255 - this[offset] + 1) * -1;
      };
      Buffer3.prototype.readInt16LE = function readInt16LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val = this[offset] | this[offset + 1] << 8;
        return val & 32768 ? val | 4294901760 : val;
      };
      Buffer3.prototype.readInt16BE = function readInt16BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 2, this.length);
        const val = this[offset + 1] | this[offset] << 8;
        return val & 32768 ? val | 4294901760 : val;
      };
      Buffer3.prototype.readInt32LE = function readInt32LE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] | this[offset + 1] << 8 | this[offset + 2] << 16 | this[offset + 3] << 24;
      };
      Buffer3.prototype.readInt32BE = function readInt32BE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return this[offset] << 24 | this[offset + 1] << 16 | this[offset + 2] << 8 | this[offset + 3];
      };
      Buffer3.prototype.readBigInt64LE = defineBigIntMethod(function readBigInt64LE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val = this[offset + 4] + this[offset + 5] * 2 ** 8 + this[offset + 6] * 2 ** 16 + (last << 24);
        return (BigInt(val) << BigInt(32)) + BigInt(first + this[++offset] * 2 ** 8 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 24);
      });
      Buffer3.prototype.readBigInt64BE = defineBigIntMethod(function readBigInt64BE(offset) {
        offset = offset >>> 0;
        validateNumber(offset, "offset");
        const first = this[offset];
        const last = this[offset + 7];
        if (first === void 0 || last === void 0) {
          boundsError(offset, this.length - 8);
        }
        const val = (first << 24) + // Overflow
        this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + this[++offset];
        return (BigInt(val) << BigInt(32)) + BigInt(this[++offset] * 2 ** 24 + this[++offset] * 2 ** 16 + this[++offset] * 2 ** 8 + last);
      });
      Buffer3.prototype.readFloatLE = function readFloatLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, true, 23, 4);
      };
      Buffer3.prototype.readFloatBE = function readFloatBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 4, this.length);
        return ieee754.read(this, offset, false, 23, 4);
      };
      Buffer3.prototype.readDoubleLE = function readDoubleLE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, true, 52, 8);
      };
      Buffer3.prototype.readDoubleBE = function readDoubleBE(offset, noAssert) {
        offset = offset >>> 0;
        if (!noAssert) checkOffset(offset, 8, this.length);
        return ieee754.read(this, offset, false, 52, 8);
      };
      function checkInt(buf, value, offset, ext, max, min) {
        if (!Buffer3.isBuffer(buf)) throw new TypeError('"buffer" argument must be a Buffer instance');
        if (value > max || value < min) throw new RangeError('"value" argument is out of bounds');
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
      }
      Buffer3.prototype.writeUintLE = Buffer3.prototype.writeUIntLE = function writeUIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let mul = 1;
        let i = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeUintBE = Buffer3.prototype.writeUIntBE = function writeUIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        byteLength2 = byteLength2 >>> 0;
        if (!noAssert) {
          const maxBytes = Math.pow(2, 8 * byteLength2) - 1;
          checkInt(this, value, offset, byteLength2, maxBytes, 0);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          this[offset + i] = value / mul & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeUint8 = Buffer3.prototype.writeUInt8 = function writeUInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 255, 0);
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer3.prototype.writeUint16LE = Buffer3.prototype.writeUInt16LE = function writeUInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer3.prototype.writeUint16BE = Buffer3.prototype.writeUInt16BE = function writeUInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 65535, 0);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer3.prototype.writeUint32LE = Buffer3.prototype.writeUInt32LE = function writeUInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset + 3] = value >>> 24;
        this[offset + 2] = value >>> 16;
        this[offset + 1] = value >>> 8;
        this[offset] = value & 255;
        return offset + 4;
      };
      Buffer3.prototype.writeUint32BE = Buffer3.prototype.writeUInt32BE = function writeUInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 4294967295, 0);
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      function wrtBigUInt64LE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        lo = lo >> 8;
        buf[offset++] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        hi = hi >> 8;
        buf[offset++] = hi;
        return offset;
      }
      function wrtBigUInt64BE(buf, value, offset, min, max) {
        checkIntBI(value, min, max, buf, offset, 7);
        let lo = Number(value & BigInt(4294967295));
        buf[offset + 7] = lo;
        lo = lo >> 8;
        buf[offset + 6] = lo;
        lo = lo >> 8;
        buf[offset + 5] = lo;
        lo = lo >> 8;
        buf[offset + 4] = lo;
        let hi = Number(value >> BigInt(32) & BigInt(4294967295));
        buf[offset + 3] = hi;
        hi = hi >> 8;
        buf[offset + 2] = hi;
        hi = hi >> 8;
        buf[offset + 1] = hi;
        hi = hi >> 8;
        buf[offset] = hi;
        return offset + 8;
      }
      Buffer3.prototype.writeBigUInt64LE = defineBigIntMethod(function writeBigUInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer3.prototype.writeBigUInt64BE = defineBigIntMethod(function writeBigUInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, BigInt(0), BigInt("0xffffffffffffffff"));
      });
      Buffer3.prototype.writeIntLE = function writeIntLE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = 0;
        let mul = 1;
        let sub = 0;
        this[offset] = value & 255;
        while (++i < byteLength2 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i - 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeIntBE = function writeIntBE(value, offset, byteLength2, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          const limit = Math.pow(2, 8 * byteLength2 - 1);
          checkInt(this, value, offset, byteLength2, limit - 1, -limit);
        }
        let i = byteLength2 - 1;
        let mul = 1;
        let sub = 0;
        this[offset + i] = value & 255;
        while (--i >= 0 && (mul *= 256)) {
          if (value < 0 && sub === 0 && this[offset + i + 1] !== 0) {
            sub = 1;
          }
          this[offset + i] = (value / mul >> 0) - sub & 255;
        }
        return offset + byteLength2;
      };
      Buffer3.prototype.writeInt8 = function writeInt8(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 1, 127, -128);
        if (value < 0) value = 255 + value + 1;
        this[offset] = value & 255;
        return offset + 1;
      };
      Buffer3.prototype.writeInt16LE = function writeInt16LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        return offset + 2;
      };
      Buffer3.prototype.writeInt16BE = function writeInt16BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 2, 32767, -32768);
        this[offset] = value >>> 8;
        this[offset + 1] = value & 255;
        return offset + 2;
      };
      Buffer3.prototype.writeInt32LE = function writeInt32LE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        this[offset] = value & 255;
        this[offset + 1] = value >>> 8;
        this[offset + 2] = value >>> 16;
        this[offset + 3] = value >>> 24;
        return offset + 4;
      };
      Buffer3.prototype.writeInt32BE = function writeInt32BE(value, offset, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) checkInt(this, value, offset, 4, 2147483647, -2147483648);
        if (value < 0) value = 4294967295 + value + 1;
        this[offset] = value >>> 24;
        this[offset + 1] = value >>> 16;
        this[offset + 2] = value >>> 8;
        this[offset + 3] = value & 255;
        return offset + 4;
      };
      Buffer3.prototype.writeBigInt64LE = defineBigIntMethod(function writeBigInt64LE(value, offset = 0) {
        return wrtBigUInt64LE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      Buffer3.prototype.writeBigInt64BE = defineBigIntMethod(function writeBigInt64BE(value, offset = 0) {
        return wrtBigUInt64BE(this, value, offset, -BigInt("0x8000000000000000"), BigInt("0x7fffffffffffffff"));
      });
      function checkIEEE754(buf, value, offset, ext, max, min) {
        if (offset + ext > buf.length) throw new RangeError("Index out of range");
        if (offset < 0) throw new RangeError("Index out of range");
      }
      function writeFloat(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 4, 34028234663852886e22, -34028234663852886e22);
        }
        ieee754.write(buf, value, offset, littleEndian, 23, 4);
        return offset + 4;
      }
      Buffer3.prototype.writeFloatLE = function writeFloatLE(value, offset, noAssert) {
        return writeFloat(this, value, offset, true, noAssert);
      };
      Buffer3.prototype.writeFloatBE = function writeFloatBE(value, offset, noAssert) {
        return writeFloat(this, value, offset, false, noAssert);
      };
      function writeDouble(buf, value, offset, littleEndian, noAssert) {
        value = +value;
        offset = offset >>> 0;
        if (!noAssert) {
          checkIEEE754(buf, value, offset, 8, 17976931348623157e292, -17976931348623157e292);
        }
        ieee754.write(buf, value, offset, littleEndian, 52, 8);
        return offset + 8;
      }
      Buffer3.prototype.writeDoubleLE = function writeDoubleLE(value, offset, noAssert) {
        return writeDouble(this, value, offset, true, noAssert);
      };
      Buffer3.prototype.writeDoubleBE = function writeDoubleBE(value, offset, noAssert) {
        return writeDouble(this, value, offset, false, noAssert);
      };
      Buffer3.prototype.copy = function copy(target, targetStart, start, end) {
        if (!Buffer3.isBuffer(target)) throw new TypeError("argument should be a Buffer");
        if (!start) start = 0;
        if (!end && end !== 0) end = this.length;
        if (targetStart >= target.length) targetStart = target.length;
        if (!targetStart) targetStart = 0;
        if (end > 0 && end < start) end = start;
        if (end === start) return 0;
        if (target.length === 0 || this.length === 0) return 0;
        if (targetStart < 0) {
          throw new RangeError("targetStart out of bounds");
        }
        if (start < 0 || start >= this.length) throw new RangeError("Index out of range");
        if (end < 0) throw new RangeError("sourceEnd out of bounds");
        if (end > this.length) end = this.length;
        if (target.length - targetStart < end - start) {
          end = target.length - targetStart + start;
        }
        const len = end - start;
        if (this === target && typeof Uint8Array.prototype.copyWithin === "function") {
          this.copyWithin(targetStart, start, end);
        } else {
          Uint8Array.prototype.set.call(
            target,
            this.subarray(start, end),
            targetStart
          );
        }
        return len;
      };
      Buffer3.prototype.fill = function fill(val, start, end, encoding) {
        if (typeof val === "string") {
          if (typeof start === "string") {
            encoding = start;
            start = 0;
            end = this.length;
          } else if (typeof end === "string") {
            encoding = end;
            end = this.length;
          }
          if (encoding !== void 0 && typeof encoding !== "string") {
            throw new TypeError("encoding must be a string");
          }
          if (typeof encoding === "string" && !Buffer3.isEncoding(encoding)) {
            throw new TypeError("Unknown encoding: " + encoding);
          }
          if (val.length === 1) {
            const code = val.charCodeAt(0);
            if (encoding === "utf8" && code < 128 || encoding === "latin1") {
              val = code;
            }
          }
        } else if (typeof val === "number") {
          val = val & 255;
        } else if (typeof val === "boolean") {
          val = Number(val);
        }
        if (start < 0 || this.length < start || this.length < end) {
          throw new RangeError("Out of range index");
        }
        if (end <= start) {
          return this;
        }
        start = start >>> 0;
        end = end === void 0 ? this.length : end >>> 0;
        if (!val) val = 0;
        let i;
        if (typeof val === "number") {
          for (i = start; i < end; ++i) {
            this[i] = val;
          }
        } else {
          const bytes2 = Buffer3.isBuffer(val) ? val : Buffer3.from(val, encoding);
          const len = bytes2.length;
          if (len === 0) {
            throw new TypeError('The value "' + val + '" is invalid for argument "value"');
          }
          for (i = 0; i < end - start; ++i) {
            this[i + start] = bytes2[i % len];
          }
        }
        return this;
      };
      var errors = {};
      function E(sym, getMessage, Base) {
        errors[sym] = class NodeError extends Base {
          constructor() {
            super();
            Object.defineProperty(this, "message", {
              value: getMessage.apply(this, arguments),
              writable: true,
              configurable: true
            });
            this.name = `${this.name} [${sym}]`;
            this.stack;
            delete this.name;
          }
          get code() {
            return sym;
          }
          set code(value) {
            Object.defineProperty(this, "code", {
              configurable: true,
              enumerable: true,
              value,
              writable: true
            });
          }
          toString() {
            return `${this.name} [${sym}]: ${this.message}`;
          }
        };
      }
      E(
        "ERR_BUFFER_OUT_OF_BOUNDS",
        function(name) {
          if (name) {
            return `${name} is outside of buffer bounds`;
          }
          return "Attempt to access memory outside buffer bounds";
        },
        RangeError
      );
      E(
        "ERR_INVALID_ARG_TYPE",
        function(name, actual) {
          return `The "${name}" argument must be of type number. Received type ${typeof actual}`;
        },
        TypeError
      );
      E(
        "ERR_OUT_OF_RANGE",
        function(str, range, input) {
          let msg = `The value of "${str}" is out of range.`;
          let received = input;
          if (Number.isInteger(input) && Math.abs(input) > 2 ** 32) {
            received = addNumericalSeparator(String(input));
          } else if (typeof input === "bigint") {
            received = String(input);
            if (input > BigInt(2) ** BigInt(32) || input < -(BigInt(2) ** BigInt(32))) {
              received = addNumericalSeparator(received);
            }
            received += "n";
          }
          msg += ` It must be ${range}. Received ${received}`;
          return msg;
        },
        RangeError
      );
      function addNumericalSeparator(val) {
        let res = "";
        let i = val.length;
        const start = val[0] === "-" ? 1 : 0;
        for (; i >= start + 4; i -= 3) {
          res = `_${val.slice(i - 3, i)}${res}`;
        }
        return `${val.slice(0, i)}${res}`;
      }
      function checkBounds(buf, offset, byteLength2) {
        validateNumber(offset, "offset");
        if (buf[offset] === void 0 || buf[offset + byteLength2] === void 0) {
          boundsError(offset, buf.length - (byteLength2 + 1));
        }
      }
      function checkIntBI(value, min, max, buf, offset, byteLength2) {
        if (value > max || value < min) {
          const n = typeof min === "bigint" ? "n" : "";
          let range;
          if (byteLength2 > 3) {
            if (min === 0 || min === BigInt(0)) {
              range = `>= 0${n} and < 2${n} ** ${(byteLength2 + 1) * 8}${n}`;
            } else {
              range = `>= -(2${n} ** ${(byteLength2 + 1) * 8 - 1}${n}) and < 2 ** ${(byteLength2 + 1) * 8 - 1}${n}`;
            }
          } else {
            range = `>= ${min}${n} and <= ${max}${n}`;
          }
          throw new errors.ERR_OUT_OF_RANGE("value", range, value);
        }
        checkBounds(buf, offset, byteLength2);
      }
      function validateNumber(value, name) {
        if (typeof value !== "number") {
          throw new errors.ERR_INVALID_ARG_TYPE(name, "number", value);
        }
      }
      function boundsError(value, length, type) {
        if (Math.floor(value) !== value) {
          validateNumber(value, type);
          throw new errors.ERR_OUT_OF_RANGE(type || "offset", "an integer", value);
        }
        if (length < 0) {
          throw new errors.ERR_BUFFER_OUT_OF_BOUNDS();
        }
        throw new errors.ERR_OUT_OF_RANGE(
          type || "offset",
          `>= ${type ? 1 : 0} and <= ${length}`,
          value
        );
      }
      var INVALID_BASE64_RE = /[^+/0-9A-Za-z-_]/g;
      function base64clean(str) {
        str = str.split("=")[0];
        str = str.trim().replace(INVALID_BASE64_RE, "");
        if (str.length < 2) return "";
        while (str.length % 4 !== 0) {
          str = str + "=";
        }
        return str;
      }
      function utf8ToBytes(string, units) {
        units = units || Infinity;
        let codePoint;
        const length = string.length;
        let leadSurrogate = null;
        const bytes2 = [];
        for (let i = 0; i < length; ++i) {
          codePoint = string.charCodeAt(i);
          if (codePoint > 55295 && codePoint < 57344) {
            if (!leadSurrogate) {
              if (codePoint > 56319) {
                if ((units -= 3) > -1) bytes2.push(239, 191, 189);
                continue;
              } else if (i + 1 === length) {
                if ((units -= 3) > -1) bytes2.push(239, 191, 189);
                continue;
              }
              leadSurrogate = codePoint;
              continue;
            }
            if (codePoint < 56320) {
              if ((units -= 3) > -1) bytes2.push(239, 191, 189);
              leadSurrogate = codePoint;
              continue;
            }
            codePoint = (leadSurrogate - 55296 << 10 | codePoint - 56320) + 65536;
          } else if (leadSurrogate) {
            if ((units -= 3) > -1) bytes2.push(239, 191, 189);
          }
          leadSurrogate = null;
          if (codePoint < 128) {
            if ((units -= 1) < 0) break;
            bytes2.push(codePoint);
          } else if (codePoint < 2048) {
            if ((units -= 2) < 0) break;
            bytes2.push(
              codePoint >> 6 | 192,
              codePoint & 63 | 128
            );
          } else if (codePoint < 65536) {
            if ((units -= 3) < 0) break;
            bytes2.push(
              codePoint >> 12 | 224,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else if (codePoint < 1114112) {
            if ((units -= 4) < 0) break;
            bytes2.push(
              codePoint >> 18 | 240,
              codePoint >> 12 & 63 | 128,
              codePoint >> 6 & 63 | 128,
              codePoint & 63 | 128
            );
          } else {
            throw new Error("Invalid code point");
          }
        }
        return bytes2;
      }
      function asciiToBytes(str) {
        const byteArray = [];
        for (let i = 0; i < str.length; ++i) {
          byteArray.push(str.charCodeAt(i) & 255);
        }
        return byteArray;
      }
      function utf16leToBytes(str, units) {
        let c, hi, lo;
        const byteArray = [];
        for (let i = 0; i < str.length; ++i) {
          if ((units -= 2) < 0) break;
          c = str.charCodeAt(i);
          hi = c >> 8;
          lo = c % 256;
          byteArray.push(lo);
          byteArray.push(hi);
        }
        return byteArray;
      }
      function base64ToBytes(str) {
        return base64.toByteArray(base64clean(str));
      }
      function blitBuffer(src, dst, offset, length) {
        let i;
        for (i = 0; i < length; ++i) {
          if (i + offset >= dst.length || i >= src.length) break;
          dst[i + offset] = src[i];
        }
        return i;
      }
      function isInstance(obj, type) {
        return obj instanceof type || obj != null && obj.constructor != null && obj.constructor.name != null && obj.constructor.name === type.name;
      }
      function numberIsNaN(obj) {
        return obj !== obj;
      }
      var hexSliceLookupTable = (function() {
        const alphabet = "0123456789abcdef";
        const table = new Array(256);
        for (let i = 0; i < 16; ++i) {
          const i16 = i * 16;
          for (let j = 0; j < 16; ++j) {
            table[i16 + j] = alphabet[i] + alphabet[j];
          }
        }
        return table;
      })();
      function defineBigIntMethod(fn) {
        return typeof BigInt === "undefined" ? BufferBigIntNotDefined : fn;
      }
      function BufferBigIntNotDefined() {
        throw new Error("BigInt not supported");
      }
    }
  });

  // web/shims/globals.js
  var import_buffer, process;
  var init_globals = __esm({
    "web/shims/globals.js"() {
      import_buffer = __toESM(require_buffer());
      process = {
        env: {},
        argv: [],
        version: "v20.0.0-browser",
        exitCode: 0,
        exit() {
        },
        on() {
        },
        stdout: { write() {
          return true;
        } },
        stderr: { write() {
          return true;
        } },
        nextTick: (fn, ...a) => Promise.resolve().then(() => fn(...a))
      };
      if (typeof globalThis.setImmediate !== "function") globalThis.setImmediate = (fn, ...args) => setTimeout(fn, 0, ...args);
    }
  });

  // cloudflare/shims/http.js
  var require_http = __commonJS({
    "cloudflare/shims/http.js"(exports, module) {
      "use strict";
      init_globals();
      var servers = /* @__PURE__ */ new Map();
      var later = (fn) => Promise.resolve().then(fn);
      function createServer(handler) {
        const srv = {
          handler,
          port: null,
          once() {
            return srv;
          },
          on() {
            return srv;
          },
          removeListener() {
            return srv;
          },
          listen(port, host, cb) {
            srv.port = port;
            servers.set(port, srv);
            later(() => {
              if (cb) cb();
            });
            return srv;
          },
          address() {
            return { port: srv.port, address: "127.0.0.1", family: "IPv4" };
          },
          close(cb) {
            servers.delete(srv.port);
            later(() => {
              if (cb) cb();
            });
            return srv;
          },
          closeAllConnections() {
          }
        };
        return srv;
      }
      function handlerOn(port) {
        const s = servers.get(port);
        return s ? s.handler : null;
      }
      module.exports = { createServer, handlerOn };
    }
  });

  // web/node_modules/path-browserify/index.js
  var require_path_browserify = __commonJS({
    "web/node_modules/path-browserify/index.js"(exports, module) {
      "use strict";
      init_globals();
      function assertPath(path) {
        if (typeof path !== "string") {
          throw new TypeError("Path must be a string. Received " + JSON.stringify(path));
        }
      }
      function normalizeStringPosix(path, allowAboveRoot) {
        var res = "";
        var lastSegmentLength = 0;
        var lastSlash = -1;
        var dots = 0;
        var code;
        for (var i = 0; i <= path.length; ++i) {
          if (i < path.length)
            code = path.charCodeAt(i);
          else if (code === 47)
            break;
          else
            code = 47;
          if (code === 47) {
            if (lastSlash === i - 1 || dots === 1) {
            } else if (lastSlash !== i - 1 && dots === 2) {
              if (res.length < 2 || lastSegmentLength !== 2 || res.charCodeAt(res.length - 1) !== 46 || res.charCodeAt(res.length - 2) !== 46) {
                if (res.length > 2) {
                  var lastSlashIndex = res.lastIndexOf("/");
                  if (lastSlashIndex !== res.length - 1) {
                    if (lastSlashIndex === -1) {
                      res = "";
                      lastSegmentLength = 0;
                    } else {
                      res = res.slice(0, lastSlashIndex);
                      lastSegmentLength = res.length - 1 - res.lastIndexOf("/");
                    }
                    lastSlash = i;
                    dots = 0;
                    continue;
                  }
                } else if (res.length === 2 || res.length === 1) {
                  res = "";
                  lastSegmentLength = 0;
                  lastSlash = i;
                  dots = 0;
                  continue;
                }
              }
              if (allowAboveRoot) {
                if (res.length > 0)
                  res += "/..";
                else
                  res = "..";
                lastSegmentLength = 2;
              }
            } else {
              if (res.length > 0)
                res += "/" + path.slice(lastSlash + 1, i);
              else
                res = path.slice(lastSlash + 1, i);
              lastSegmentLength = i - lastSlash - 1;
            }
            lastSlash = i;
            dots = 0;
          } else if (code === 46 && dots !== -1) {
            ++dots;
          } else {
            dots = -1;
          }
        }
        return res;
      }
      function _format(sep, pathObject) {
        var dir = pathObject.dir || pathObject.root;
        var base = pathObject.base || (pathObject.name || "") + (pathObject.ext || "");
        if (!dir) {
          return base;
        }
        if (dir === pathObject.root) {
          return dir + base;
        }
        return dir + sep + base;
      }
      var posix = {
        // path.resolve([from ...], to)
        resolve: function resolve() {
          var resolvedPath = "";
          var resolvedAbsolute = false;
          var cwd;
          for (var i = arguments.length - 1; i >= -1 && !resolvedAbsolute; i--) {
            var path;
            if (i >= 0)
              path = arguments[i];
            else {
              if (cwd === void 0)
                cwd = process.cwd();
              path = cwd;
            }
            assertPath(path);
            if (path.length === 0) {
              continue;
            }
            resolvedPath = path + "/" + resolvedPath;
            resolvedAbsolute = path.charCodeAt(0) === 47;
          }
          resolvedPath = normalizeStringPosix(resolvedPath, !resolvedAbsolute);
          if (resolvedAbsolute) {
            if (resolvedPath.length > 0)
              return "/" + resolvedPath;
            else
              return "/";
          } else if (resolvedPath.length > 0) {
            return resolvedPath;
          } else {
            return ".";
          }
        },
        normalize: function normalize(path) {
          assertPath(path);
          if (path.length === 0) return ".";
          var isAbsolute = path.charCodeAt(0) === 47;
          var trailingSeparator = path.charCodeAt(path.length - 1) === 47;
          path = normalizeStringPosix(path, !isAbsolute);
          if (path.length === 0 && !isAbsolute) path = ".";
          if (path.length > 0 && trailingSeparator) path += "/";
          if (isAbsolute) return "/" + path;
          return path;
        },
        isAbsolute: function isAbsolute(path) {
          assertPath(path);
          return path.length > 0 && path.charCodeAt(0) === 47;
        },
        join: function join() {
          if (arguments.length === 0)
            return ".";
          var joined;
          for (var i = 0; i < arguments.length; ++i) {
            var arg = arguments[i];
            assertPath(arg);
            if (arg.length > 0) {
              if (joined === void 0)
                joined = arg;
              else
                joined += "/" + arg;
            }
          }
          if (joined === void 0)
            return ".";
          return posix.normalize(joined);
        },
        relative: function relative(from, to) {
          assertPath(from);
          assertPath(to);
          if (from === to) return "";
          from = posix.resolve(from);
          to = posix.resolve(to);
          if (from === to) return "";
          var fromStart = 1;
          for (; fromStart < from.length; ++fromStart) {
            if (from.charCodeAt(fromStart) !== 47)
              break;
          }
          var fromEnd = from.length;
          var fromLen = fromEnd - fromStart;
          var toStart = 1;
          for (; toStart < to.length; ++toStart) {
            if (to.charCodeAt(toStart) !== 47)
              break;
          }
          var toEnd = to.length;
          var toLen = toEnd - toStart;
          var length = fromLen < toLen ? fromLen : toLen;
          var lastCommonSep = -1;
          var i = 0;
          for (; i <= length; ++i) {
            if (i === length) {
              if (toLen > length) {
                if (to.charCodeAt(toStart + i) === 47) {
                  return to.slice(toStart + i + 1);
                } else if (i === 0) {
                  return to.slice(toStart + i);
                }
              } else if (fromLen > length) {
                if (from.charCodeAt(fromStart + i) === 47) {
                  lastCommonSep = i;
                } else if (i === 0) {
                  lastCommonSep = 0;
                }
              }
              break;
            }
            var fromCode = from.charCodeAt(fromStart + i);
            var toCode = to.charCodeAt(toStart + i);
            if (fromCode !== toCode)
              break;
            else if (fromCode === 47)
              lastCommonSep = i;
          }
          var out = "";
          for (i = fromStart + lastCommonSep + 1; i <= fromEnd; ++i) {
            if (i === fromEnd || from.charCodeAt(i) === 47) {
              if (out.length === 0)
                out += "..";
              else
                out += "/..";
            }
          }
          if (out.length > 0)
            return out + to.slice(toStart + lastCommonSep);
          else {
            toStart += lastCommonSep;
            if (to.charCodeAt(toStart) === 47)
              ++toStart;
            return to.slice(toStart);
          }
        },
        _makeLong: function _makeLong(path) {
          return path;
        },
        dirname: function dirname(path) {
          assertPath(path);
          if (path.length === 0) return ".";
          var code = path.charCodeAt(0);
          var hasRoot = code === 47;
          var end = -1;
          var matchedSlash = true;
          for (var i = path.length - 1; i >= 1; --i) {
            code = path.charCodeAt(i);
            if (code === 47) {
              if (!matchedSlash) {
                end = i;
                break;
              }
            } else {
              matchedSlash = false;
            }
          }
          if (end === -1) return hasRoot ? "/" : ".";
          if (hasRoot && end === 1) return "//";
          return path.slice(0, end);
        },
        basename: function basename(path, ext) {
          if (ext !== void 0 && typeof ext !== "string") throw new TypeError('"ext" argument must be a string');
          assertPath(path);
          var start = 0;
          var end = -1;
          var matchedSlash = true;
          var i;
          if (ext !== void 0 && ext.length > 0 && ext.length <= path.length) {
            if (ext.length === path.length && ext === path) return "";
            var extIdx = ext.length - 1;
            var firstNonSlashEnd = -1;
            for (i = path.length - 1; i >= 0; --i) {
              var code = path.charCodeAt(i);
              if (code === 47) {
                if (!matchedSlash) {
                  start = i + 1;
                  break;
                }
              } else {
                if (firstNonSlashEnd === -1) {
                  matchedSlash = false;
                  firstNonSlashEnd = i + 1;
                }
                if (extIdx >= 0) {
                  if (code === ext.charCodeAt(extIdx)) {
                    if (--extIdx === -1) {
                      end = i;
                    }
                  } else {
                    extIdx = -1;
                    end = firstNonSlashEnd;
                  }
                }
              }
            }
            if (start === end) end = firstNonSlashEnd;
            else if (end === -1) end = path.length;
            return path.slice(start, end);
          } else {
            for (i = path.length - 1; i >= 0; --i) {
              if (path.charCodeAt(i) === 47) {
                if (!matchedSlash) {
                  start = i + 1;
                  break;
                }
              } else if (end === -1) {
                matchedSlash = false;
                end = i + 1;
              }
            }
            if (end === -1) return "";
            return path.slice(start, end);
          }
        },
        extname: function extname(path) {
          assertPath(path);
          var startDot = -1;
          var startPart = 0;
          var end = -1;
          var matchedSlash = true;
          var preDotState = 0;
          for (var i = path.length - 1; i >= 0; --i) {
            var code = path.charCodeAt(i);
            if (code === 47) {
              if (!matchedSlash) {
                startPart = i + 1;
                break;
              }
              continue;
            }
            if (end === -1) {
              matchedSlash = false;
              end = i + 1;
            }
            if (code === 46) {
              if (startDot === -1)
                startDot = i;
              else if (preDotState !== 1)
                preDotState = 1;
            } else if (startDot !== -1) {
              preDotState = -1;
            }
          }
          if (startDot === -1 || end === -1 || // We saw a non-dot character immediately before the dot
          preDotState === 0 || // The (right-most) trimmed path component is exactly '..'
          preDotState === 1 && startDot === end - 1 && startDot === startPart + 1) {
            return "";
          }
          return path.slice(startDot, end);
        },
        format: function format(pathObject) {
          if (pathObject === null || typeof pathObject !== "object") {
            throw new TypeError('The "pathObject" argument must be of type Object. Received type ' + typeof pathObject);
          }
          return _format("/", pathObject);
        },
        parse: function parse(path) {
          assertPath(path);
          var ret = { root: "", dir: "", base: "", ext: "", name: "" };
          if (path.length === 0) return ret;
          var code = path.charCodeAt(0);
          var isAbsolute = code === 47;
          var start;
          if (isAbsolute) {
            ret.root = "/";
            start = 1;
          } else {
            start = 0;
          }
          var startDot = -1;
          var startPart = 0;
          var end = -1;
          var matchedSlash = true;
          var i = path.length - 1;
          var preDotState = 0;
          for (; i >= start; --i) {
            code = path.charCodeAt(i);
            if (code === 47) {
              if (!matchedSlash) {
                startPart = i + 1;
                break;
              }
              continue;
            }
            if (end === -1) {
              matchedSlash = false;
              end = i + 1;
            }
            if (code === 46) {
              if (startDot === -1) startDot = i;
              else if (preDotState !== 1) preDotState = 1;
            } else if (startDot !== -1) {
              preDotState = -1;
            }
          }
          if (startDot === -1 || end === -1 || // We saw a non-dot character immediately before the dot
          preDotState === 0 || // The (right-most) trimmed path component is exactly '..'
          preDotState === 1 && startDot === end - 1 && startDot === startPart + 1) {
            if (end !== -1) {
              if (startPart === 0 && isAbsolute) ret.base = ret.name = path.slice(1, end);
              else ret.base = ret.name = path.slice(startPart, end);
            }
          } else {
            if (startPart === 0 && isAbsolute) {
              ret.name = path.slice(1, startDot);
              ret.base = path.slice(1, end);
            } else {
              ret.name = path.slice(startPart, startDot);
              ret.base = path.slice(startPart, end);
            }
            ret.ext = path.slice(startDot, end);
          }
          if (startPart > 0) ret.dir = path.slice(0, startPart - 1);
          else if (isAbsolute) ret.dir = "/";
          return ret;
        },
        sep: "/",
        delimiter: ":",
        win32: null,
        posix: null
      };
      posix.posix = posix;
      module.exports = posix;
    }
  });

  // web/node_modules/events/events.js
  var require_events = __commonJS({
    "web/node_modules/events/events.js"(exports, module) {
      "use strict";
      init_globals();
      var R = typeof Reflect === "object" ? Reflect : null;
      var ReflectApply = R && typeof R.apply === "function" ? R.apply : function ReflectApply2(target, receiver, args) {
        return Function.prototype.apply.call(target, receiver, args);
      };
      var ReflectOwnKeys;
      if (R && typeof R.ownKeys === "function") {
        ReflectOwnKeys = R.ownKeys;
      } else if (Object.getOwnPropertySymbols) {
        ReflectOwnKeys = function ReflectOwnKeys2(target) {
          return Object.getOwnPropertyNames(target).concat(Object.getOwnPropertySymbols(target));
        };
      } else {
        ReflectOwnKeys = function ReflectOwnKeys2(target) {
          return Object.getOwnPropertyNames(target);
        };
      }
      function ProcessEmitWarning(warning) {
        if (console && console.warn) console.warn(warning);
      }
      var NumberIsNaN = Number.isNaN || function NumberIsNaN2(value) {
        return value !== value;
      };
      function EventEmitter() {
        EventEmitter.init.call(this);
      }
      module.exports = EventEmitter;
      module.exports.once = once;
      EventEmitter.EventEmitter = EventEmitter;
      EventEmitter.prototype._events = void 0;
      EventEmitter.prototype._eventsCount = 0;
      EventEmitter.prototype._maxListeners = void 0;
      var defaultMaxListeners = 10;
      function checkListener(listener) {
        if (typeof listener !== "function") {
          throw new TypeError('The "listener" argument must be of type Function. Received type ' + typeof listener);
        }
      }
      Object.defineProperty(EventEmitter, "defaultMaxListeners", {
        enumerable: true,
        get: function() {
          return defaultMaxListeners;
        },
        set: function(arg) {
          if (typeof arg !== "number" || arg < 0 || NumberIsNaN(arg)) {
            throw new RangeError('The value of "defaultMaxListeners" is out of range. It must be a non-negative number. Received ' + arg + ".");
          }
          defaultMaxListeners = arg;
        }
      });
      EventEmitter.init = function() {
        if (this._events === void 0 || this._events === Object.getPrototypeOf(this)._events) {
          this._events = /* @__PURE__ */ Object.create(null);
          this._eventsCount = 0;
        }
        this._maxListeners = this._maxListeners || void 0;
      };
      EventEmitter.prototype.setMaxListeners = function setMaxListeners(n) {
        if (typeof n !== "number" || n < 0 || NumberIsNaN(n)) {
          throw new RangeError('The value of "n" is out of range. It must be a non-negative number. Received ' + n + ".");
        }
        this._maxListeners = n;
        return this;
      };
      function _getMaxListeners(that) {
        if (that._maxListeners === void 0)
          return EventEmitter.defaultMaxListeners;
        return that._maxListeners;
      }
      EventEmitter.prototype.getMaxListeners = function getMaxListeners() {
        return _getMaxListeners(this);
      };
      EventEmitter.prototype.emit = function emit(type) {
        var args = [];
        for (var i = 1; i < arguments.length; i++) args.push(arguments[i]);
        var doError = type === "error";
        var events = this._events;
        if (events !== void 0)
          doError = doError && events.error === void 0;
        else if (!doError)
          return false;
        if (doError) {
          var er;
          if (args.length > 0)
            er = args[0];
          if (er instanceof Error) {
            throw er;
          }
          var err = new Error("Unhandled error." + (er ? " (" + er.message + ")" : ""));
          err.context = er;
          throw err;
        }
        var handler = events[type];
        if (handler === void 0)
          return false;
        if (typeof handler === "function") {
          ReflectApply(handler, this, args);
        } else {
          var len = handler.length;
          var listeners = arrayClone(handler, len);
          for (var i = 0; i < len; ++i)
            ReflectApply(listeners[i], this, args);
        }
        return true;
      };
      function _addListener(target, type, listener, prepend) {
        var m;
        var events;
        var existing;
        checkListener(listener);
        events = target._events;
        if (events === void 0) {
          events = target._events = /* @__PURE__ */ Object.create(null);
          target._eventsCount = 0;
        } else {
          if (events.newListener !== void 0) {
            target.emit(
              "newListener",
              type,
              listener.listener ? listener.listener : listener
            );
            events = target._events;
          }
          existing = events[type];
        }
        if (existing === void 0) {
          existing = events[type] = listener;
          ++target._eventsCount;
        } else {
          if (typeof existing === "function") {
            existing = events[type] = prepend ? [listener, existing] : [existing, listener];
          } else if (prepend) {
            existing.unshift(listener);
          } else {
            existing.push(listener);
          }
          m = _getMaxListeners(target);
          if (m > 0 && existing.length > m && !existing.warned) {
            existing.warned = true;
            var w = new Error("Possible EventEmitter memory leak detected. " + existing.length + " " + String(type) + " listeners added. Use emitter.setMaxListeners() to increase limit");
            w.name = "MaxListenersExceededWarning";
            w.emitter = target;
            w.type = type;
            w.count = existing.length;
            ProcessEmitWarning(w);
          }
        }
        return target;
      }
      EventEmitter.prototype.addListener = function addListener(type, listener) {
        return _addListener(this, type, listener, false);
      };
      EventEmitter.prototype.on = EventEmitter.prototype.addListener;
      EventEmitter.prototype.prependListener = function prependListener(type, listener) {
        return _addListener(this, type, listener, true);
      };
      function onceWrapper() {
        if (!this.fired) {
          this.target.removeListener(this.type, this.wrapFn);
          this.fired = true;
          if (arguments.length === 0)
            return this.listener.call(this.target);
          return this.listener.apply(this.target, arguments);
        }
      }
      function _onceWrap(target, type, listener) {
        var state = { fired: false, wrapFn: void 0, target, type, listener };
        var wrapped = onceWrapper.bind(state);
        wrapped.listener = listener;
        state.wrapFn = wrapped;
        return wrapped;
      }
      EventEmitter.prototype.once = function once2(type, listener) {
        checkListener(listener);
        this.on(type, _onceWrap(this, type, listener));
        return this;
      };
      EventEmitter.prototype.prependOnceListener = function prependOnceListener(type, listener) {
        checkListener(listener);
        this.prependListener(type, _onceWrap(this, type, listener));
        return this;
      };
      EventEmitter.prototype.removeListener = function removeListener(type, listener) {
        var list, events, position, i, originalListener;
        checkListener(listener);
        events = this._events;
        if (events === void 0)
          return this;
        list = events[type];
        if (list === void 0)
          return this;
        if (list === listener || list.listener === listener) {
          if (--this._eventsCount === 0)
            this._events = /* @__PURE__ */ Object.create(null);
          else {
            delete events[type];
            if (events.removeListener)
              this.emit("removeListener", type, list.listener || listener);
          }
        } else if (typeof list !== "function") {
          position = -1;
          for (i = list.length - 1; i >= 0; i--) {
            if (list[i] === listener || list[i].listener === listener) {
              originalListener = list[i].listener;
              position = i;
              break;
            }
          }
          if (position < 0)
            return this;
          if (position === 0)
            list.shift();
          else {
            spliceOne(list, position);
          }
          if (list.length === 1)
            events[type] = list[0];
          if (events.removeListener !== void 0)
            this.emit("removeListener", type, originalListener || listener);
        }
        return this;
      };
      EventEmitter.prototype.off = EventEmitter.prototype.removeListener;
      EventEmitter.prototype.removeAllListeners = function removeAllListeners(type) {
        var listeners, events, i;
        events = this._events;
        if (events === void 0)
          return this;
        if (events.removeListener === void 0) {
          if (arguments.length === 0) {
            this._events = /* @__PURE__ */ Object.create(null);
            this._eventsCount = 0;
          } else if (events[type] !== void 0) {
            if (--this._eventsCount === 0)
              this._events = /* @__PURE__ */ Object.create(null);
            else
              delete events[type];
          }
          return this;
        }
        if (arguments.length === 0) {
          var keys = Object.keys(events);
          var key;
          for (i = 0; i < keys.length; ++i) {
            key = keys[i];
            if (key === "removeListener") continue;
            this.removeAllListeners(key);
          }
          this.removeAllListeners("removeListener");
          this._events = /* @__PURE__ */ Object.create(null);
          this._eventsCount = 0;
          return this;
        }
        listeners = events[type];
        if (typeof listeners === "function") {
          this.removeListener(type, listeners);
        } else if (listeners !== void 0) {
          for (i = listeners.length - 1; i >= 0; i--) {
            this.removeListener(type, listeners[i]);
          }
        }
        return this;
      };
      function _listeners(target, type, unwrap) {
        var events = target._events;
        if (events === void 0)
          return [];
        var evlistener = events[type];
        if (evlistener === void 0)
          return [];
        if (typeof evlistener === "function")
          return unwrap ? [evlistener.listener || evlistener] : [evlistener];
        return unwrap ? unwrapListeners(evlistener) : arrayClone(evlistener, evlistener.length);
      }
      EventEmitter.prototype.listeners = function listeners(type) {
        return _listeners(this, type, true);
      };
      EventEmitter.prototype.rawListeners = function rawListeners(type) {
        return _listeners(this, type, false);
      };
      EventEmitter.listenerCount = function(emitter, type) {
        if (typeof emitter.listenerCount === "function") {
          return emitter.listenerCount(type);
        } else {
          return listenerCount.call(emitter, type);
        }
      };
      EventEmitter.prototype.listenerCount = listenerCount;
      function listenerCount(type) {
        var events = this._events;
        if (events !== void 0) {
          var evlistener = events[type];
          if (typeof evlistener === "function") {
            return 1;
          } else if (evlistener !== void 0) {
            return evlistener.length;
          }
        }
        return 0;
      }
      EventEmitter.prototype.eventNames = function eventNames() {
        return this._eventsCount > 0 ? ReflectOwnKeys(this._events) : [];
      };
      function arrayClone(arr, n) {
        var copy = new Array(n);
        for (var i = 0; i < n; ++i)
          copy[i] = arr[i];
        return copy;
      }
      function spliceOne(list, index) {
        for (; index + 1 < list.length; index++)
          list[index] = list[index + 1];
        list.pop();
      }
      function unwrapListeners(arr) {
        var ret = new Array(arr.length);
        for (var i = 0; i < ret.length; ++i) {
          ret[i] = arr[i].listener || arr[i];
        }
        return ret;
      }
      function once(emitter, name) {
        return new Promise(function(resolve, reject) {
          function errorListener(err) {
            emitter.removeListener(name, resolver);
            reject(err);
          }
          function resolver() {
            if (typeof emitter.removeListener === "function") {
              emitter.removeListener("error", errorListener);
            }
            resolve([].slice.call(arguments));
          }
          ;
          eventTargetAgnosticAddListener(emitter, name, resolver, { once: true });
          if (name !== "error") {
            addErrorHandlerIfEventEmitter(emitter, errorListener, { once: true });
          }
        });
      }
      function addErrorHandlerIfEventEmitter(emitter, handler, flags) {
        if (typeof emitter.on === "function") {
          eventTargetAgnosticAddListener(emitter, "error", handler, flags);
        }
      }
      function eventTargetAgnosticAddListener(emitter, name, listener, flags) {
        if (typeof emitter.on === "function") {
          if (flags.once) {
            emitter.once(name, listener);
          } else {
            emitter.on(name, listener);
          }
        } else if (typeof emitter.addEventListener === "function") {
          emitter.addEventListener(name, function wrapListener(arg) {
            if (flags.once) {
              emitter.removeEventListener(name, wrapListener);
            }
            listener(arg);
          });
        } else {
          throw new TypeError('The "emitter" argument must be of type EventEmitter. Received type ' + typeof emitter);
        }
      }
    }
  });

  // cloudflare/shims/net.js
  var require_net = __commonJS({
    "cloudflare/shims/net.js"(exports, module) {
      "use strict";
      init_globals();
      var { EventEmitter } = require_events();
      var listeners = /* @__PURE__ */ new Map();
      var later = (fn) => Promise.resolve().then(fn);
      var Socket = class extends EventEmitter {
        constructor() {
          super();
          this.peer = null;
          this.destroyed = false;
        }
        write(data) {
          if (this.destroyed || !this.peer) return false;
          const peer = this.peer, copy = import_buffer.Buffer.from(data);
          later(() => {
            if (!peer.destroyed) peer.emit("data", copy);
          });
          return true;
        }
        end() {
          this.destroy();
          return this;
        }
        destroy() {
          if (this.destroyed) return this;
          this.destroyed = true;
          const peer = this.peer;
          later(() => {
            this.emit("close");
            if (peer && !peer.destroyed) {
              peer.destroyed = true;
              peer.emit("close");
            }
          });
          return this;
        }
        setTimeout() {
          return this;
        }
        setNoDelay() {
          return this;
        }
      };
      var Server = class extends EventEmitter {
        constructor(onConnection) {
          super();
          this.onConnection = onConnection;
          this.port = null;
          this.listening = false;
        }
        listen(port, host, cb) {
          if (typeof host === "function") {
            cb = host;
          }
          if (listeners.has(port)) {
            later(() => {
              const e = new Error("listen EADDRINUSE " + port);
              e.code = "EADDRINUSE";
              this.emit("error", e);
            });
            return this;
          }
          this.port = port;
          this.listening = true;
          listeners.set(port, this);
          later(() => {
            if (cb) cb();
            this.emit("listening");
          });
          return this;
        }
        address() {
          return { port: this.port, address: "127.0.0.1", family: "IPv4" };
        }
        close(cb) {
          if (this.listening && listeners.get(this.port) === this) listeners.delete(this.port);
          this.listening = false;
          later(() => {
            if (cb) cb();
            this.emit("close");
          });
          return this;
        }
      };
      function createServer(onConnection) {
        return new Server(onConnection);
      }
      function connect(opts) {
        const client = new Socket();
        later(() => {
          const srv = listeners.get(opts && opts.port);
          if (!srv || !srv.listening) {
            const e = new Error("connect ECONNREFUSED 127.0.0.1:" + (opts && opts.port));
            e.code = "ECONNREFUSED";
            client.destroyed = true;
            client.emit("error", e);
            client.emit("close");
            return;
          }
          const side = new Socket();
          side.peer = client;
          client.peer = side;
          srv.onConnection(side);
          client.emit("connect");
        });
        return client;
      }
      module.exports = { createServer, connect, createConnection: connect, Socket, Server };
    }
  });

  // src/hl7/mllp.js
  var require_mllp = __commonJS({
    "src/hl7/mllp.js"(exports, module) {
      "use strict";
      init_globals();
      var net = require_net();
      var VT = 11;
      var FS = 28;
      var CR = 13;
      var HOST = "127.0.0.1";
      var MAX_FRAME = 1048576;
      function frame(text) {
        return import_buffer.Buffer.concat([import_buffer.Buffer.from([VT]), import_buffer.Buffer.from(String(text), "utf8"), import_buffer.Buffer.from([FS, CR])]);
      }
      var Deframer = class {
        constructor() {
          this.buf = import_buffer.Buffer.alloc(0);
        }
        push(chunk) {
          this.buf = this.buf.length ? import_buffer.Buffer.concat([this.buf, chunk]) : import_buffer.Buffer.from(chunk);
          const out = [];
          for (; ; ) {
            const vt = this.buf.indexOf(VT);
            if (vt < 0) {
              this.buf = import_buffer.Buffer.alloc(0);
              break;
            }
            if (vt > 0) this.buf = this.buf.subarray(vt);
            const fs = this.buf.indexOf(FS, 1);
            if (fs < 0) {
              if (this.buf.length - 1 > MAX_FRAME) {
                this.buf = import_buffer.Buffer.alloc(0);
                throw new Error("frame too large");
              }
              break;
            }
            if (fs + 1 >= this.buf.length) {
              if (fs > MAX_FRAME) {
                this.buf = import_buffer.Buffer.alloc(0);
                throw new Error("frame too large");
              }
              break;
            }
            const end = this.buf[fs + 1] === CR ? fs + 2 : fs + 1;
            out.push(this.buf.subarray(1, fs).toString("utf8"));
            this.buf = this.buf.subarray(end);
          }
          return out;
        }
      };
      function listen({ port, handle }) {
        return new Promise((resolve, reject) => {
          const sockets = /* @__PURE__ */ new Set();
          const server = net.createServer((socket) => {
            sockets.add(socket);
            socket.on("close", () => sockets.delete(socket));
            socket.on("error", () => {
            });
            const d = new Deframer();
            socket.on("data", (chunk) => {
              try {
                for (const text of d.push(chunk)) socket.write(frame(handle(text)));
              } catch (e) {
                socket.destroy();
              }
            });
          });
          server.once("error", reject);
          server.listen(port, HOST, () => {
            server.removeListener("error", reject);
            server.on("error", () => {
            });
            resolve({
              port: server.address().port,
              address: () => server.address().address,
              close: () => new Promise((res) => {
                server.close(() => res());
                for (const s of sockets) s.destroy();
              })
            });
          });
        });
      }
      function request(messages, { port, timeoutMs = 5e3 } = {}) {
        return new Promise((resolve, reject) => {
          const replies = [];
          const d = new Deframer();
          let done = false, next = 0;
          const socket = net.connect({ host: HOST, port });
          const finish = (err, val) => {
            if (done) return;
            done = true;
            clearTimeout(timer);
            if (err) {
              socket.destroy();
              reject(err);
            } else {
              socket.end();
              resolve(val);
            }
          };
          const timer = setTimeout(() => {
            const e = new Error("timed out");
            e.code = "ETIMEDOUT";
            finish(e);
          }, timeoutMs);
          const sendNext = () => socket.write(frame(messages[next++]));
          socket.on("connect", () => {
            if (!messages.length) finish(null, []);
            else sendNext();
          });
          socket.on("data", (chunk) => {
            let texts;
            try {
              texts = d.push(chunk);
            } catch (e) {
              return finish(e);
            }
            for (const t of texts) {
              replies.push(t);
              if (replies.length === messages.length) return finish(null, replies);
              sendNext();
            }
          });
          socket.on("error", (e) => finish(e));
          socket.on("close", () => {
            const e = new Error("connection closed before all ACKs arrived");
            e.code = "ECONNRESET";
            finish(e);
          });
        });
      }
      module.exports = { VT, FS, CR, HOST, MAX_FRAME, frame, Deframer, listen, request };
    }
  });

  // cloudflare/shims/fs.js
  var require_fs = __commonJS({
    "cloudflare/shims/fs.js"(exports, module) {
      "use strict";
      init_globals();
      var files = /* @__PURE__ */ new Map();
      var fds = /* @__PURE__ */ new Map();
      var nextFd = 3;
      var norm = (p) => String(p).replace(/\\/g, "/");
      function missing(p) {
        const e = new Error("ENOENT: no such file, " + p);
        e.code = "ENOENT";
        return e;
      }
      var text = (d) => typeof d === "string" ? d : import_buffer.Buffer.from(d).toString("utf8");
      function mkdirSync() {
        return void 0;
      }
      function existsSync(p) {
        return files.has(norm(p));
      }
      function readFileSync(p, enc) {
        p = norm(p);
        if (!files.has(p)) throw missing(p);
        const s = files.get(p);
        return enc ? s : import_buffer.Buffer.from(s, "utf8");
      }
      function openSync(p, flags) {
        p = norm(p);
        flags = flags || "r";
        if (flags === "w") files.set(p, "");
        else if (flags === "a") {
          if (!files.has(p)) files.set(p, "");
        } else if (!files.has(p)) throw missing(p);
        const fd = nextFd++;
        fds.set(fd, p);
        return fd;
      }
      function writeSync(fd, data) {
        const p = fds.get(fd);
        if (p === void 0) {
          const e = new Error("EBADF");
          e.code = "EBADF";
          throw e;
        }
        const s = text(data);
        files.set(p, files.get(p) + s);
        return import_buffer.Buffer.byteLength(s);
      }
      function fsyncSync() {
        return void 0;
      }
      function closeSync(fd) {
        fds.delete(fd);
      }
      function renameSync(a, b) {
        a = norm(a);
        b = norm(b);
        if (!files.has(a)) throw missing(a);
        files.set(b, files.get(a));
        files.delete(a);
      }
      function statSync(p) {
        p = norm(p);
        if (!files.has(p)) throw missing(p);
        const size = import_buffer.Buffer.byteLength(files.get(p));
        return { size, isFile: () => true, isDirectory: () => false };
      }
      module.exports = { mkdirSync, existsSync, readFileSync, openSync, writeSync, fsyncSync, closeSync, renameSync, statSync };
    }
  });

  // config/params.json
  var require_params = __commonJS({
    "config/params.json"(exports, module) {
      module.exports = {
        capacity: { value: 20, label_ar: "\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0639\u0646\u0627\u064A\u0629", source_ar: "\u0639\u0646\u0627\u064A\u0629 \u0645\u062D\u0627\u0643\u0627\u0629 \u0628\u0640 20 \u0633\u0631\u064A\u0631\u064B\u0627\u060C \u0643\u0645\u0627 \u0641\u064A \u0627\u0644\u062F\u064A\u0643", kind: "given", range: [1, 200] },
        ratio: { value: 2, label_ar: "\u0645\u0631\u0636\u0649 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636 \u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629", source_ar: "\u0627\u0644\u0645\u062C\u0644\u0633 \u0627\u0644\u062A\u0645\u0631\u064A\u0636\u064A \u0627\u0644\u0623\u0631\u062F\u0646\u064A 2008\u060C \u0643\u0645\u0627 \u0641\u064A \u0627\u0644\u062F\u064A\u0643", kind: "given", range: [1, 6] },
        rosterDay: { value: 9, label_ar: "\u0645\u0645\u0631\u0636\u0648\u0646 \u0639\u0644\u0649 \u062C\u062F\u0648\u0644 07:00", source_ar: "\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644 (9 / 8 / 8). \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629: \u062C\u062F\u0648\u0644 \u0627\u0644\u0648\u062D\u062F\u0629", kind: "example", range: [0, 100] },
        rosterEve: { value: 8, label_ar: "\u0645\u0645\u0631\u0636\u0648\u0646 \u0639\u0644\u0649 \u062C\u062F\u0648\u0644 15:00", source_ar: "\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644", kind: "example", range: [0, 100] },
        rosterNight: { value: 8, label_ar: "\u0645\u0645\u0631\u0636\u0648\u0646 \u0639\u0644\u0649 \u062C\u062F\u0648\u0644 23:00", source_ar: "\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644", kind: "example", range: [0, 100] },
        census: { value: 14, label_ar: "\u0645\u0631\u0636\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0622\u0646", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636 \u0633\u064A\u0646\u0627\u0631\u064A\u0648 \u0627\u0644\u0639\u0631\u0636. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u0623\u062A\u064A \u0645\u0646 \u062E\u0637 \u062D\u0643\u064A\u0645", kind: "assumption", range: [0, 200] },
        admitsPerDay: { value: 4.5, label_ar: "\u062F\u062E\u0648\u0644\u0627\u062A \u0639\u0627\u062F\u064A\u0629 \u0644\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0627\u0644\u064A\u0648\u0645", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0, 100] },
        meanLosDays: { value: 3.5, label_ar: "\u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0628\u0642\u0627\u0621 \u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629 (\u064A\u0648\u0645)", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0.2, 60] },
        priorA: { value: 8, label_ar: "\u0628\u062F\u0627\u064A\u0629 \u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0648\u0635\u0648\u0644: \u0648\u0635\u0644\u0648\u0627", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636\u0646\u0627 \u0645\u0646 \u0627\u0644\u062F\u064A\u0643: Beta(8,2) = 80%", kind: "team", range: [0.1, 1e3] },
        priorB: { value: 2, label_ar: "\u0628\u062F\u0627\u064A\u0629 \u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0648\u0635\u0648\u0644: \u0644\u0645 \u064A\u0635\u0644\u0648\u0627", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636\u0646\u0627 \u0645\u0646 \u0627\u0644\u062F\u064A\u0643", kind: "team", range: [0.1, 1e3] },
        qRed: { value: 0.6, label_ar: "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \xB7 \u0623\u062D\u0645\u0631", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0, 1] },
        qYellow: { value: 0.2, label_ar: "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \xB7 \u0623\u0635\u0641\u0631", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0, 1] },
        qGreen: { value: 0.02, label_ar: "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \xB7 \u0623\u062E\u0636\u0631", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0, 1] },
        edDelayMinH: { value: 1, label_ar: "\u0645\u0646 \u0627\u0644\u0637\u0648\u0627\u0631\u0626 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629: \u0623\u0642\u0644 \u0645\u062F\u0629 (\u0633\u0627\u0639\u0629)", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0, 48] },
        edDelayMaxH: { value: 3, label_ar: "\u0645\u0646 \u0627\u0644\u0637\u0648\u0627\u0631\u0626 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629: \u0623\u0637\u0648\u0644 \u0645\u062F\u0629 (\u0633\u0627\u0639\u0629)", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636", kind: "assumption", range: [0, 48] },
        level: { value: 0.8, label_ar: "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637", source_ar: "P80 \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u064B\u0627\u060C \u0648\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u064A\u062E\u062A\u0627\u0631", kind: "choice", range: [0.5, 0.99] },
        futures: { value: 2e3, label_ar: "\u0639\u062F\u062F \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0644\u0643\u0644 \u062A\u062D\u062F\u064A\u062B", source_ar: "2,000 \u0643\u0645\u0627 \u0641\u064A \u0627\u0644\u062F\u064A\u0643", kind: "choice", range: [200, 2e4] },
        seed: { value: 20261126, label_ar: "\u0627\u0644\u0628\u0630\u0631\u0629 \u0627\u0644\u0639\u0634\u0648\u0627\u0626\u064A\u0629", source_ar: "\u0631\u0642\u0645 \u062B\u0627\u0628\u062A \u062D\u062A\u0649 \u062A\u0639\u0637\u064A \u0627\u0644\u0645\u062F\u062E\u0644\u0627\u062A \u0646\u0641\u0633\u0647\u0627 \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0646\u0641\u0633\u0647\u0627", kind: "choice", range: [0, 4294967295] }
      };
    }
  });

  // config/m6.json
  var require_m6 = __commonJS({
    "config/m6.json"(exports, module) {
      module.exports = {
        orCancelA: { value: 0.93, label_ar: "\u0628\u062F\u0627\u064A\u0629 \u062A\u0642\u062F\u064A\u0631 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A: \u0623\u064F\u0644\u063A\u064A\u062A", source_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u062C\u0627\u0645\u0639\u0629 \u0627\u0644\u0623\u0631\u062F\u0646\u064A\u0629 2012\u20132016: \u0623\u064F\u0644\u063A\u064A\u062A 9.3% \u0645\u0646 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629 (PMID 28835881). \u0642\u0648\u0629 \u0627\u0644\u062A\u0642\u062F\u064A\u0631 10 \u0645\u062B\u0644 \u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0625\u0633\u0639\u0627\u0641: \u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642", kind: "team", range: [0.1, 1e3] },
        orCancelB: { value: 9.07, label_ar: "\u0628\u062F\u0627\u064A\u0629 \u062A\u0642\u062F\u064A\u0631 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A: \u0644\u0645 \u062A\u064F\u0644\u063A\u064E", source_ar: "Beta(0.93, 9.07) \u0645\u062A\u0648\u0633\u0637\u0647 9.3% \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0646\u0641\u0633\u0647\u060C \u0648\u0642\u0648\u062A\u0647 10 \u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642", kind: "team", range: [0.1, 1e3] },
        qCardiac: { value: 0.9, label_ar: "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \xB7 \u0639\u0645\u0644\u064A\u0629 \u0642\u0644\u0628", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636: \u0645\u0639\u0638\u0645 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629 \u062A\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0639\u062F\u0647\u0627. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649", kind: "assumption", range: [0, 1] },
        qNeuro: { value: 0.6, label_ar: "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \xB7 \u0639\u0645\u0644\u064A\u0629 \u062F\u0645\u0627\u063A", source_ar: "\u0627\u0641\u062A\u0631\u0627\u0636: \u0643\u062B\u064A\u0631 \u0645\u0646 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u062F\u0645\u0627\u063A \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629 \u062A\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0639\u062F\u0647\u0627\u060C \u0644\u0627 \u0643\u0644\u0647\u0627. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649", kind: "assumption", range: [0, 1] },
        networkFutures: { value: 600, label_ar: "\u0639\u062F\u062F \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649 \u0641\u064A \u0627\u0644\u0634\u0628\u0643\u0629", source_ar: "600 \u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649 \u062D\u062A\u0649 \u064A\u0628\u0642\u0649 \u0643\u0644 \u062A\u062D\u062F\u064A\u062B \u0633\u0631\u064A\u0639\u064B\u0627. \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u062A\u0628\u0642\u0649 \u0639\u0644\u0649 2,000", kind: "choice", range: [200, 2e4] }
      };
    }
  });

  // src/engine/engine.js
  var require_engine = __commonJS({
    "src/engine/engine.js"(exports, module) {
      "use strict";
      init_globals();
      var CONFIG = require_params();
      var M6_CONFIG = require_m6();
      var KINDS = ["given", "example", "team", "assumption", "choice"];
      var FIELDS = ["value", "label_ar", "source_ar", "kind", "range"];
      function validateConfig(cfg, name) {
        name = name || "params.json";
        if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) throw new Error(name + ": not an object");
        var keys = Object.keys(cfg);
        if (!keys.length) throw new Error(name + ": empty");
        keys.forEach(function(key) {
          var e = cfg[key];
          if (!e || typeof e !== "object" || Array.isArray(e)) throw new Error(name + ' "' + key + '": entry is not an object');
          var f = Object.keys(e);
          FIELDS.forEach(function(n) {
            if (f.indexOf(n) < 0) throw new Error(name + ' "' + key + '": missing field ' + n);
          });
          f.forEach(function(n) {
            if (FIELDS.indexOf(n) < 0) throw new Error(name + ' "' + key + '": unexpected field ' + n);
          });
          if (KINDS.indexOf(e.kind) < 0) throw new Error(name + ' "' + key + '": bad kind ' + e.kind);
          if (!Array.isArray(e.range) || e.range.length !== 2 || !isFinite(e.range[0]) || !isFinite(e.range[1]) || typeof e.range[0] !== "number" || typeof e.range[1] !== "number") {
            throw new Error(name + ' "' + key + '": range must be two finite numbers');
          }
          if (typeof e.value !== "number" || !isFinite(e.value)) throw new Error(name + ' "' + key + '": value is not a finite number');
          if (!(e.range[0] <= e.value && e.value <= e.range[1])) throw new Error(name + ' "' + key + '": value outside range');
          if (typeof e.label_ar !== "string" || !e.label_ar.trim()) throw new Error(name + ' "' + key + '": label_ar is empty');
          if (typeof e.source_ar !== "string" || !e.source_ar.trim()) throw new Error(name + ' "' + key + '": source_ar is empty');
        });
      }
      validateConfig(CONFIG, "params.json");
      var PARAMS = {};
      var META = Object.keys(CONFIG).map(function(key) {
        var e = CONFIG[key];
        PARAMS[key] = e.value;
        return { key, label: e.label_ar, src: e.source_ar, kind: e.kind, min: e.range[0], max: e.range[1] };
      });
      function m6Values(cfg) {
        validateConfig(cfg, "m6.json");
        var out = {};
        Object.keys(cfg).forEach(function(key) {
          if (Object.prototype.hasOwnProperty.call(CONFIG, key)) throw new Error('m6.json "' + key + '": key already in params.json');
          out[key] = cfg[key].value;
        });
        ["orCancelA", "orCancelB", "qCardiac", "qNeuro", "networkFutures"].forEach(function(key) {
          if (!Object.prototype.hasOwnProperty.call(out, key)) throw new Error("m6.json: missing " + key);
        });
        if (!(out.orCancelA > 0 && out.orCancelB > 0)) throw new Error("m6.json: orCancelA and orCancelB must be above 0");
        if (Math.round(out.networkFutures) !== out.networkFutures) throw new Error("m6.json: networkFutures must be a whole number");
        return out;
      }
      var M6 = m6Values(M6_CONFIG);
      var TZ_OFFSET_MIN = 180;
      function clone(o) {
        var r = {};
        for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) r[k] = o[k];
        return r;
      }
      function clean(p) {
        var out = clone(PARAMS);
        for (var i = 0; i < META.length; i++) {
          var m = META[i], v = Number(p && p[m.key]);
          if (!isFinite(v)) v = PARAMS[m.key];
          out[m.key] = Math.min(m.max, Math.max(m.min, v));
        }
        if (out.edDelayMaxH < out.edDelayMinH) out.edDelayMaxH = out.edDelayMinH;
        out.capacity = Math.round(out.capacity);
        out.ratio = Math.round(out.ratio);
        out.futures = Math.round(out.futures);
        out.seed = p && isFinite(Number(p.seed)) ? Number(p.seed) >>> 0 : PARAMS.seed;
        return out;
      }
      function mulberry32(a) {
        return function() {
          a |= 0;
          a = a + 1831565813 | 0;
          var t = Math.imul(a ^ a >>> 15, 1 | a);
          t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
          return ((t ^ t >>> 14) >>> 0) / 4294967296;
        };
      }
      function poisson(rng, lam) {
        if (lam <= 0) return 0;
        var L = Math.exp(-lam), k = 0, p = 1;
        do {
          k++;
          p *= rng();
        } while (p > L);
        return k - 1;
      }
      function normal(rng) {
        var u = 1 - rng(), v = rng();
        return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
      }
      function gamma(rng, k) {
        if (k < 1) return gamma(rng, 1 + k) * Math.pow(rng(), 1 / k);
        var d = k - 1 / 3, c = 1 / Math.sqrt(9 * d);
        for (; ; ) {
          var x, v;
          do {
            x = normal(rng);
            v = 1 + c * x;
          } while (v <= 0);
          v = v * v * v;
          var u = rng();
          if (u < 1 - 0.0331 * x * x * x * x) return d * v;
          if (Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
        }
      }
      function betaDraw(rng, a, b) {
        var x = gamma(rng, a), y = gamma(rng, b);
        return x / (x + y);
      }
      function quantile(sorted, q) {
        var pos = (sorted.length - 1) * q, lo = Math.floor(pos), hi = Math.ceil(pos);
        return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
      }
      function r1(x) {
        return Math.round(x * 10) / 10;
      }
      var WEEKDAYS = ["\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0627\u062B\u0646\u064A\u0646", "\u0627\u0644\u062B\u0644\u0627\u062B\u0627\u0621", "\u0627\u0644\u0623\u0631\u0628\u0639\u0627\u0621", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629", "\u0627\u0644\u0633\u0628\u062A"];
      var SHIFT_HOURS = [7, 15, 23];
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      function shiftStarts(now, n) {
        var out = [];
        var ms = Math.floor(now.getTime() / 36e5) * 36e5;
        while (out.length < n) {
          ms += 36e5;
          var d = new Date(ms + TZ_OFFSET_MIN * 6e4);
          var h = d.getUTCHours();
          if (SHIFT_HOURS.indexOf(h) >= 0) {
            var e = new Date(ms + 8 * 36e5 + TZ_OFFSET_MIN * 6e4);
            out.push({
              offMin: Math.round((ms - now.getTime()) / 6e4),
              hour: h,
              weekday: WEEKDAYS[d.getUTCDay()],
              dmy: pad(d.getUTCDate()) + "/" + pad(d.getUTCMonth() + 1),
              start: pad(h) + ":00",
              end: pad(e.getUTCHours()) + ":00"
            });
          }
        }
        return out;
      }
      function rosterFor(p, hour) {
        return hour === 7 ? p.rosterDay : hour === 15 ? p.rosterEve : p.rosterNight;
      }
      function nursesFor(bedsShown, p) {
        var b = Math.min(bedsShown, p.capacity);
        return Math.ceil(b / p.ratio - 1e-9);
      }
      function tonightIndex(shifts) {
        for (var i = 0; i < shifts.length; i++) if (shifts[i].hour === 23) return i;
        return -1;
      }
      var TRIAGES = ["red", "yellow", "green"];
      function orSlots(lists) {
        return lists.map(function(L) {
          var ops = Array.isArray(L && L.ops) ? L.ops : [];
          var total = Math.max(0, Math.round(Number(L && L.total) || 0));
          var slots = [], k, n;
          for (k = 0; k < ops.length; k++) {
            n = Math.round(Number(ops[k] && ops[k].n));
            if (!(n >= 1)) n = k + 1;
            if (n > total) total = n;
          }
          for (k = 0; k < total; k++) slots.push(null);
          for (k = 0; k < ops.length; k++) {
            var op = ops[k] || {};
            n = Math.round(Number(op.n));
            if (!(n >= 1)) n = k + 1;
            var endMin = Number(op.endMin), qq = Number(op.q);
            if (!isFinite(endMin)) continue;
            slots[n - 1] = { endMin, q: isFinite(qq) ? Math.min(1, Math.max(0, qq)) : 0 };
          }
          var c = L ? L.cancelled : null;
          var reconciled = typeof c === "number" && isFinite(c);
          return { slots, pCancel: reconciled ? Math.min(1, Math.max(0, c / Math.max(1, total))) : null };
        });
      }
      function forecast(params, signals, ledger, now, extras, more) {
        var t0 = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
        var p = clean(params);
        var shifts = shiftStarts(now, 9);
        var N = p.futures, step = 30;
        var hz = 1 - Math.exp(-step / (p.meanLosDays * 1440));
        var lam = p.admitsPerDay * step / 1440;
        var meanLosMin = p.meanLosDays * 1440;
        var q = { red: p.qRed, yellow: p.qYellow, green: p.qGreen };
        var S = shifts.length, i, f, s;
        var total = [];
        for (s = 0; s < S; s++) total.push(new Float64Array(N));
        var sigs = signals || [];
        var la = ledger ? ledger.a : p.priorA, lb = ledger ? ledger.b : p.priorB;
        var ors = more && Array.isArray(more.orLists) && more.orLists.length ? orSlots(more.orLists) : null;
        var ol = more && more.orLedger;
        var oa = ol && ol.a > 0 ? Number(ol.a) : M6.orCancelA, ob = ol && ol.b > 0 ? Number(ol.b) : M6.orCancelB;
        var orAdd = ors ? new Float64Array(S) : null;
        var curSum = new Float64Array(S), baseSum = new Float64Array(S), sigSum = [];
        for (var g0 = 0; g0 < sigs.length; g0++) sigSum.push(new Float64Array(S));
        for (f = 0; f < N; f++) {
          var rb = mulberry32(p.seed + Math.imul(f + 1, 2654435761) >>> 0);
          var c = Math.round(p.census), si = 0;
          var co = c;
          for (var t = 0; si < S; t += step) {
            while (si < S && shifts[si].offMin <= t) {
              total[si][f] = c;
              curSum[si] += co;
              baseSum[si] += c;
              si++;
            }
            var d = 0, dc = 0;
            for (i = 0; i < c; i++) if (rb() < hz) {
              d++;
              if (i < co) dc++;
            }
            c = c - d + poisson(rb, lam);
            co -= dc;
          }
          if (sigs.length) {
            var rs = mulberry32((p.seed ^ 2654435769) + Math.imul(f + 1, 40503) >>> 0);
            var paCall = betaDraw(rs, la, lb);
            for (var g = 0; g < sigs.length; g++) {
              var sg = sigs[g];
              var pa = sg.arrived === null || sg.arrived === void 0 ? paCall : sg.arrived / Math.max(1, sg.total);
              for (var k = 0; k < TRIAGES.length; k++) {
                var tri = TRIAGES[k], n = sg.counts && sg.counts[tri] || 0;
                for (var j = 0; j < n; j++) {
                  var arrives = rs() < pa, icu = rs() < q[tri];
                  var delay = (p.edDelayMinH + rs() * (p.edDelayMaxH - p.edDelayMinH)) * 60;
                  var los = -Math.log(1 - rs()) * meanLosMin;
                  if (!arrives || !icu) continue;
                  var ta = (sg.atMin || 0) + (sg.etaMin || 0) + delay;
                  for (s = 0; s < S; s++) {
                    var at = shifts[s].offMin;
                    if (at >= ta && at < ta + los) {
                      total[s][f] += 1;
                      sigSum[g][s] += 1;
                    }
                  }
                }
              }
            }
          }
          if (ors) {
            var ro = mulberry32((p.seed ^ 2246822507) + Math.imul(f + 1, 69069) >>> 0);
            var pcDraw = betaDraw(ro, oa, ob);
            for (var li = 0; li < ors.length; li++) {
              var OL = ors[li];
              var pc = OL.pCancel === null ? pcDraw : OL.pCancel;
              for (var oi = 0; oi < OL.slots.length; oi++) {
                var slot = OL.slots[oi];
                var happens = ro() >= pc, u = ro(), stay = -Math.log(1 - ro()) * meanLosMin;
                if (!slot || !happens || !(u < slot.q)) continue;
                for (s = 0; s < S; s++) {
                  var ot = shifts[s].offMin;
                  if (ot >= slot.endMin && ot < slot.endMin + stay) {
                    total[s][f] += 1;
                    orAdd[s] += 1;
                  }
                }
              }
            }
          }
        }
        var out = shifts.map(function(sh, idx) {
          var arr = Array.prototype.slice.call(total[idx]).sort(function(a, b2) {
            return a - b2;
          });
          var mean = 0;
          for (i = 0; i < arr.length; i++) mean += arr[i];
          mean /= arr.length;
          var plan = r1(quantile(arr, p.level));
          var ex = extras && typeof extras === "object" ? extras[sh.dmy + " " + sh.start] : 0;
          var extra = typeof ex === "number" && isFinite(ex) && Math.floor(ex) === ex ? Math.max(0, Math.min(20, ex)) : 0;
          var roster = rosterFor(p, sh.hour) + extra;
          var nurses = nursesFor(plan, p);
          var row = {
            offMin: sh.offMin,
            hour: sh.hour,
            weekday: sh.weekday,
            dmy: sh.dmy,
            start: sh.start,
            end: sh.end,
            p10: r1(quantile(arr, 0.1)),
            p50: r1(quantile(arr, 0.5)),
            p90: r1(quantile(arr, 0.9)),
            plan,
            mean: r1(mean),
            overCapacity: plan > p.capacity ? r1(plan - p.capacity) : 0,
            roster,
            staffedBeds: Math.min(p.capacity, roster * p.ratio),
            nurses,
            gap: nurses - roster
          };
          if (orAdd) row.orAdded = r1(orAdd[idx] / N);
          var staffed = row.staffedBeds, staffed1 = Math.min(p.capacity, (roster + 1) * p.ratio);
          var lo = arr[0], hi = arr[arr.length - 1], counts = [], over = 0, over1 = 0, full = 0, overCap = 0;
          for (i = 0; i <= hi - lo; i++) counts.push(0);
          for (i = 0; i < arr.length; i++) {
            var b = arr[i];
            counts[b - lo]++;
            if (b > staffed) over++;
            if (b > staffed1) over1++;
            if (b >= staffed) full++;
            if (b > p.capacity) overCap++;
          }
          row.shortCount = over;
          row.pShort = share(over, N);
          row.pShortPlus1 = share(over1, N);
          row.pNoFree = share(full, N);
          row.pOverCap = share(overCap, N);
          row.staffedBedsPlus1 = staffed1;
          row.pEnough = share(N - over, N);
          row.pEnoughPlus1 = share(N - over1, N);
          row.hist = { min: lo, counts };
          row.bedOdds = bedOdds(arr, N);
          var sigMeans = [], sum = baseSum[idx];
          for (var g1 = 0; g1 < sigs.length; g1++) {
            var addsAny = false;
            for (var s1 = 0; s1 < S; s1++) if (sigSum[g1][s1] > 0) {
              addsAny = true;
              break;
            }
            if (addsAny) sigMeans.push({ id: sigs[g1].id || null, mean: mean1(sigSum[g1][idx], N) });
            sum += sigSum[g1][idx];
          }
          if (orAdd) sum += orAdd[idx];
          row.sources = {
            current: mean1(curSum[idx], N),
            routine: mean1(baseSum[idx] - curSum[idx], N),
            signals: sigMeans,
            orList: orAdd ? mean1(orAdd[idx], N) : 0,
            total: mean1(sum, N),
            staffed
          };
          return row;
        });
        var stride = Math.floor(N / 24), paths = [];
        for (var k2 = 0; k2 < 24 && k2 * stride < N; k2++) {
          var path = [];
          for (s = 0; s < S; s++) path.push(total[s][k2 * stride]);
          paths.push(path);
        }
        var t1 = typeof performance !== "undefined" && performance.now ? performance.now() : Date.now();
        var result = { shifts: out, futures: N, level: p.level, ms: Math.round(t1 - t0), params: p, paths };
        Object.defineProperty(result, "totals", { value: total, enumerable: false });
        return result;
      }
      function share(count, n) {
        return Number((count * 100 / n).toFixed(1));
      }
      function mean1(sum, n) {
        return Number((sum / n).toFixed(1));
      }
      function shortShare(totalsOfShift, staffed) {
        var c = 0;
        for (var i = 0; i < totalsOfShift.length; i++) if (totalsOfShift[i] > staffed) c++;
        return share(c, totalsOfShift.length);
      }
      var BED_ODDS_MAX = 20;
      function bedOdds(totalsOfShift, n) {
        var N = n || totalsOfShift.length, atLeast = [], k, i;
        for (k = 0; k <= BED_ODDS_MAX + 1; k++) atLeast.push(0);
        for (i = 0; i < totalsOfShift.length; i++) {
          var b = Math.max(0, Math.min(BED_ODDS_MAX, Math.floor(totalsOfShift[i])));
          atLeast[b]++;
        }
        for (k = BED_ODDS_MAX - 1; k >= 0; k--) atLeast[k] += atLeast[k + 1];
        var out = [null];
        for (k = 1; k <= BED_ODDS_MAX; k++) out.push(share(atLeast[k], N));
        return out;
      }
      function round6(x) {
        return Math.round(x * 1e6) / 1e6;
      }
      function orLedgerInit() {
        return { a: M6.orCancelA, b: M6.orCancelB, lists: 0, booked: 0, cancelled: 0 };
      }
      function orLedgerUpdate(l, cancelled, booked) {
        return {
          a: round6(l.a + cancelled),
          b: round6(l.b + (booked - cancelled)),
          lists: l.lists + 1,
          booked: l.booked + booked,
          cancelled: l.cancelled + cancelled
        };
      }
      function orLedgerCorrect(l, from, to) {
        var d = to - from;
        return { a: round6(l.a + d), b: round6(l.b - d), lists: l.lists, booked: l.booked, cancelled: l.cancelled + d };
      }
      function ledgerInit(p) {
        var c = clean(p);
        return { a: c.priorA, b: c.priorB, calls: 0, reported: 0, arrived: 0 };
      }
      function ledgerUpdate(l, arrived, reported) {
        return { a: l.a + arrived, b: l.b + (reported - arrived), calls: l.calls + 1, reported: l.reported + reported, arrived: l.arrived + arrived };
      }
      function ledgerMean(l) {
        return l.a / (l.a + l.b);
      }
      module.exports = {
        PARAMS,
        META,
        CONFIG,
        KINDS,
        TZ_OFFSET_MIN,
        M6,
        M6_CONFIG,
        validateConfig,
        clean,
        forecast,
        shiftStarts,
        nursesFor,
        rosterFor,
        tonightIndex,
        share,
        shortShare,
        bedOdds,
        BED_ODDS_MAX,
        mean1,
        ledgerInit,
        ledgerUpdate,
        ledgerMean,
        orLedgerInit,
        orLedgerUpdate,
        orLedgerCorrect,
        _rng: { mulberry32, poisson, betaDraw, quantile }
      };
    }
  });

  // src/sim/clock.js
  var require_clock = __commonJS({
    "src/sim/clock.js"(exports, module) {
      "use strict";
      init_globals();
      var CLOCK_ISO = "2026-11-26T09:30:00+03:00";
      var CLOCK = new Date(CLOCK_ISO);
      module.exports = { CLOCK, CLOCK_ISO };
    }
  });

  // src/hl7/message.js
  var require_message = __commonJS({
    "src/hl7/message.js"(exports, module) {
      "use strict";
      init_globals();
      var { TZ_OFFSET_MIN } = require_engine();
      var { CLOCK } = require_clock();
      var SEG = "\r";
      var TRIAGES = ["red", "yellow", "green"];
      var TRIAGE_CODE = { red: "RED", yellow: "YELLOW", green: "GREEN" };
      var CODE_TRIAGE = { RED: "red", YELLOW: "yellow", GREEN: "green" };
      var IDENTITY_SEGMENTS = ["PID", "NK1", "GT1", "IN1", "DG1", "OBX"];
      var ALLOWED_SEGMENTS = ["MSH", "EVN", "PV1", "ZPA"];
      var ALL_SEGMENTS = ["MSH", "EVN", "PV1", "ZPA", "ZOR", "ZCN", "ZPC"];
      var CANCEL_REASONS = ["CANCEL", "UPDATE"];
      var CAUSES = [
        { code: "FIRE", label_ar: "\u062D\u0631\u064A\u0642" },
        { code: "RTA", label_ar: "\u062D\u0627\u062F\u062B \u0633\u064A\u0631" },
        { code: "COLLAPSE", label_ar: "\u0627\u0646\u0647\u064A\u0627\u0631 \u0645\u0628\u0646\u0649" },
        { code: "HAZMAT", label_ar: "\u0645\u0648\u0627\u062F \u062E\u0637\u0631\u0629" },
        { code: "OTHER", label_ar: "\u063A\u064A\u0631 \u0630\u0644\u0643" }
      ];
      var ETAS = [
        { min: 15, label_ar: "15 \u062F\u0642\u064A\u0642\u0629" },
        { min: 30, label_ar: "30 \u062F\u0642\u064A\u0642\u0629" },
        { min: 45, label_ar: "45 \u062F\u0642\u064A\u0642\u0629" },
        { min: 60, label_ar: "\u0633\u0627\u0639\u0629 \u0623\u0648 \u0623\u0643\u062B\u0631" }
      ];
      var OR_TYPES = [
        { code: "CARDIAC", label_ar: "\u0639\u0645\u0644\u064A\u0629 \u0642\u0644\u0628", q_key: "qCardiac" },
        { code: "NEURO", label_ar: "\u0639\u0645\u0644\u064A\u0629 \u062F\u0645\u0627\u063A", q_key: "qNeuro" }
      ];
      var CENSUS_EVENTS = ["ADMIT", "DISCHARGE"];
      var SAFE_ID = /^[A-Za-z0-9_.-]{1,40}$/;
      var EMS_SENDER = { app: "EMS-SIM", fac: "CIVIL-DEFENCE-SIM" };
      var HAKEEM_SENDER = { app: "HAKEEM-SIM", fac: "EHS-SIM" };
      var SENDERS = [EMS_SENDER];
      var ALL_SENDERS = [EMS_SENDER, HAKEEM_SENDER];
      var RECEIVER = { app: "TEBYAN", fac: "ICU-DEMO" };
      var SIGNAL_ID = /^(S\d{3,6}|EMS-\d{12}-[0-9A-F]{4})$/;
      var LIST_ID = /^L\d{3,6}$/;
      var BATCH_ID = /^C\d{3,6}$/;
      var SAFE_APP = /^[A-Za-z0-9_.-]{0,40}$/;
      var OR_WINDOW_MIN = 72 * 60;
      var has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
      var KIND_RULES = {
        prealert: { segments: ["MSH", "EVN", "PV1", "ZPA"], senders: [EMS_SENDER] },
        orlist: { segments: ["MSH", "ZOR"], senders: [HAKEEM_SENDER] },
        census: { segments: ["MSH", "EVN", "PV1", "ZCN"], senders: [HAKEEM_SENDER] },
        prealert_cancel: { segments: ["MSH", "EVN", "PV1", "ZPC"], senders: [EMS_SENDER] }
      };
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      function ts(d) {
        const x = new Date(d.getTime() + TZ_OFFSET_MIN * 6e4);
        return "" + x.getUTCFullYear() + pad(x.getUTCMonth() + 1) + pad(x.getUTCDate()) + pad(x.getUTCHours()) + pad(x.getUTCMinutes()) + pad(x.getUTCSeconds());
      }
      function wallStamp(d) {
        return ts(d).slice(0, 12);
      }
      function parseWall(s) {
        const m = /^(\d{4})(\d{2})(\d{2})(\d{2})(\d{2})$/.exec(String(s || ""));
        if (!m) return null;
        const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]), h = Number(m[4]), mi = Number(m[5]);
        if (mo < 1 || mo > 12 || d < 1 || h > 23 || mi > 59) return null;
        const utc = Date.UTC(y, mo - 1, d, h, mi);
        const back = new Date(utc);
        if (back.getUTCFullYear() !== y || back.getUTCMonth() !== mo - 1 || back.getUTCDate() !== d) return null;
        return new Date(utc - TZ_OFFSET_MIN * 6e4);
      }
      function kindOf(type) {
        const t = String(type || "");
        if (/^ADT\^A14(\^ADT_A05)?$/.test(t)) return "prealert";
        if (t === "SIU^S12^SIU_S12") return "orlist";
        if (t === "ADT^A01^ADT_A01" || t === "ADT^A03^ADT_A03") return "census";
        if (t === "ADT^A27^ADT_A21") return "prealert_cancel";
        return null;
      }
      function censusEventOf(type) {
        const t = String(type || "");
        if (t === "ADT^A01^ADT_A01") return "ADMIT";
        if (t === "ADT^A03^ADT_A03") return "DISCHARGE";
        return null;
      }
      function triggerOf(type) {
        const k = kindOf(type);
        if (k === "orlist") return "S12";
        if (k === "census") return censusEventOf(type) === "ADMIT" ? "A01" : "A03";
        if (k === "prealert_cancel") return "A27";
        return "A14";
      }
      function a14(o) {
        return [
          "MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|" + ts(o.at) + "||ADT^A14^ADT_A05|" + o.controlId + "|P|2.5",
          "EVN|A14|" + ts(o.at),
          "PV1|1|E|ICU",
          "ZPA|" + o.signalId + "|" + o.index + "/" + o.total + "|" + TRIAGE_CODE[o.triage] + "|" + o.cause + "|" + o.etaMin
        ].join(SEG);
      }
      function siu(o) {
        return [
          "MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|" + ts(o.at) + "||SIU^S12^SIU_S12|" + o.controlId + "|P|2.5",
          "ZOR|" + o.listId + "|" + o.index + "/" + o.total + "|" + o.opType + "|" + o.start + "|" + o.durationMin
        ].join(SEG);
      }
      function adt(o) {
        const trig = o.event === "DISCHARGE" ? "A03" : "A01";
        return [
          "MSH|^~\\&|HAKEEM-SIM|EHS-SIM|TEBYAN|ICU-DEMO|" + ts(o.at) + "||ADT^" + trig + "^ADT_" + trig + "|" + o.controlId + "|P|2.5",
          "EVN|" + trig + "|" + ts(o.at),
          "PV1|1|I|ICU",
          "ZCN|" + o.batchId + "|" + o.index + "/" + o.total + "|" + o.event
        ].join(SEG);
      }
      function a27(o) {
        return [
          "MSH|^~\\&|EMS-SIM|CIVIL-DEFENCE-SIM|TEBYAN|ICU-DEMO|" + ts(o.at) + "||ADT^A27^ADT_A21|" + o.signalId + "-X|P|2.5",
          "EVN|A27|" + ts(o.at),
          "PV1|1|E|ICU",
          "ZPC|" + o.signalId + "|" + o.reason + (o.reason === "UPDATE" ? "|" + o.replacedBy : "")
        ].join(SEG);
      }
      function nOfTotal(v) {
        const nt = String(v || "").split("/");
        return { index: Number(nt[0]), total: Number(nt[1]) };
      }
      function parse(msg) {
        const lines = String(msg).split(/\r\n|\r|\n/).filter((l) => l.length > 0);
        const segs = lines.map((l) => l.split("|"));
        const out = { segments: segs.map((s) => s[0]), segs, ok: false };
        let msh = null, zpa = null, zor = null, zcn = null, zpc = null;
        for (let i = 0; i < segs.length; i++) {
          if (segs[i][0] === "MSH") msh = segs[i];
          if (segs[i][0] === "ZPA") zpa = segs[i];
          if (segs[i][0] === "ZOR") zor = segs[i];
          if (segs[i][0] === "ZCN") zcn = segs[i];
          if (segs[i][0] === "ZPC") zpc = segs[i];
        }
        if (!msh) return out;
        out.sendApp = msh[2] || "";
        out.sendFac = msh[3] || "";
        out.recvApp = msh[4] || "";
        out.recvFac = msh[5] || "";
        out.time = msh[6] || "";
        out.type = msh[8] || "";
        out.controlId = msh[9] || "";
        out.version = msh[11] || "";
        if (zpa) {
          const nt = nOfTotal(zpa[2]);
          out.zpa = {
            signalId: zpa[1] || "",
            index: nt.index,
            total: nt.total,
            triage: has(CODE_TRIAGE, zpa[3] || "") ? CODE_TRIAGE[zpa[3]] : null,
            cause: zpa[4] || "",
            etaMin: Number(zpa[5])
          };
        }
        if (zor) {
          const nt = nOfTotal(zor[2]);
          out.zor = { listId: zor[1] || "", index: nt.index, total: nt.total, opType: zor[3] || "", start: zor[4] || "", durationMin: Number(zor[5]) };
        }
        if (zcn) {
          const nt = nOfTotal(zcn[2]);
          out.zcn = { batchId: zcn[1] || "", index: nt.index, total: nt.total, event: zcn[3] || "" };
        }
        if (zpc) out.zpc = { signalId: zpc[1] || "", reason: zpc[2] || "", replacedBy: zpc[3] || "" };
        out.ok = true;
        return out;
      }
      function fieldLabel(seg, idx) {
        return seg + "-" + (seg === "MSH" ? idx + 1 : idx);
      }
      function badField(segs, evn1) {
        for (const s of segs) {
          const n = s[0];
          const f = (i) => s[i] === void 0 ? "" : s[i];
          const tailEmpty = (from) => {
            for (let i = from; i < s.length; i++) if (s[i] !== "") return i;
            return -1;
          };
          let bad = -1;
          if (n === "MSH") {
            for (let i = 2; i <= 5; i++) if (!/^[A-Za-z0-9_.-]{0,40}$/.test(f(i))) {
              bad = i;
              break;
            }
            if (bad < 0 && !/^\d{8,14}$/.test(f(6))) bad = 6;
            if (bad < 0 && f(7) !== "") bad = 7;
            if (bad < 0 && !/^[PDT]?$/.test(f(10))) bad = 10;
            if (bad < 0 && !/^[0-9.]{0,8}$/.test(f(11))) bad = 11;
            if (bad < 0) bad = tailEmpty(12);
          } else if (n === "EVN") {
            if (evn1.indexOf(f(1)) < 0) bad = 1;
            if (bad < 0 && !/^(\d{8,14})?$/.test(f(2))) bad = 2;
            if (bad < 0) bad = tailEmpty(3);
          } else if (n === "PV1") {
            if (!/^\d{0,4}$/.test(f(1))) bad = 1;
            if (bad < 0 && !/^[A-Z]{0,2}$/.test(f(2))) bad = 2;
            if (bad < 0 && !/^[A-Za-z0-9_.-]{0,40}$/.test(f(3))) bad = 3;
            if (bad < 0) bad = tailEmpty(4);
          } else if (n === "ZPA" || n === "ZOR") {
            bad = tailEmpty(6);
          } else if (n === "ZCN" || n === "ZPC") {
            bad = tailEmpty(4);
          }
          if (bad >= 0) return fieldLabel(n, bad);
        }
        return null;
      }
      var fail = (code, reason) => ({ ok: false, code, reason });
      var OK = () => ({ ok: true, code: "OK", reason: "" });
      var FIELD_REASON = (bf) => "\u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639 (" + bf + "). \u062A\u0628\u064A\u0627\u0646 \u064A\u0642\u0628\u0644 \u0623\u0639\u062F\u0627\u062F\u064B\u0627 \u0648\u0631\u0645\u0648\u0632\u064B\u0627 \u0645\u062D\u062F\u062F\u0629 \u0641\u0642\u0637.";
      function validatePrealert(segs, msh) {
        const z = segs.find((s) => s[0] === "ZPA");
        if (!z) return fail("NO_ZPA", "\u0645\u0642\u0637\u0639 ZPA \u0646\u0627\u0642\u0635.");
        if (!SIGNAL_ID.test(z[1] || "")) return fail("SIGNAL", "\u0631\u0642\u0645 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 (ZPA-1) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        if (!has(CODE_TRIAGE, z[3] || "")) return fail("TRIAGE", "\u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u062E\u0645\u0651\u0646\u0647.");
        if (!CAUSES.some((c) => c.code === z[4])) return fail("CAUSE", "\u0633\u0628\u0628 \u0627\u0644\u062D\u0627\u062F\u062B \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u062E\u0645\u0651\u0646\u0647.");
        if (!/^\d{1,4}$/.test(z[5] || "") || Number(z[5]) > 1440) return fail("ETA", "\u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        const mi = /^(\d{1,3})\/(\d{1,3})$/.exec(z[2] || "");
        if (!mi || !(Number(mi[1]) >= 1 && Number(mi[1]) <= Number(mi[2]) && Number(mi[2]) <= 180)) {
          return fail("INDEX", "\u062A\u0631\u0642\u064A\u0645 \u0627\u0644\u0645\u0631\u064A\u0636 (n/total) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        }
        if (msh[9] !== z[1] + "-" + mi[1]) return fail("CONTROL_ID", "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 (MSH-10) \u0644\u0627 \u064A\u0637\u0627\u0628\u0642 \u0631\u0642\u0645 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0648\u062A\u0631\u0642\u064A\u0645 \u0627\u0644\u0645\u0631\u064A\u0636.");
        const bf = badField(segs, ["A14", ""]);
        if (bf) return fail("FIELD", FIELD_REASON(bf));
        return OK();
      }
      function validateOrList(segs, msh, clock) {
        const z = segs.find((s) => s[0] === "ZOR");
        if (!z) return fail("NO_ZOR", "\u0645\u0642\u0637\u0639 ZOR \u0646\u0627\u0642\u0635.");
        if (!LIST_ID.test(z[1] || "")) return fail("LIST", "\u0631\u0642\u0645 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A (ZOR-1) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        if (!OR_TYPES.some((t) => t.code === z[3])) return fail("OP_TYPE", "\u0646\u0648\u0639 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u062E\u0645\u0651\u0646\u0647.");
        const start = parseWall(z[4]);
        if (!start) return fail("START", "\u0645\u0648\u0639\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0629 (ZOR-4) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        const ahead = (start.getTime() - clock.getTime()) / 6e4;
        if (!(ahead > 0 && ahead <= OR_WINDOW_MIN)) return fail("START", "\u0645\u0648\u0639\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u062E\u0627\u0631\u062C \u0627\u0644\u0633\u0627\u0639\u0627\u062A \u0627\u0644\u0640 72 \u0627\u0644\u0642\u0627\u062F\u0645\u0629.");
        if (!/^\d{1,4}$/.test(z[5] || "") || Number(z[5]) < 30 || Number(z[5]) > 720) {
          return fail("DURATION", "\u0645\u062F\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0646 30 \u0625\u0644\u0649 720 \u062F\u0642\u064A\u0642\u0629.");
        }
        const mi = /^(\d{1,2})\/(\d{1,2})$/.exec(z[2] || "");
        if (!mi || !(Number(mi[1]) >= 1 && Number(mi[1]) <= Number(mi[2]) && Number(mi[2]) <= 20)) {
          return fail("INDEX", "\u062A\u0631\u0642\u064A\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 (n/total) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        }
        if (msh[9] !== z[1] + "-" + mi[1]) return fail("CONTROL_ID", "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 (MSH-10) \u0644\u0627 \u064A\u0637\u0627\u0628\u0642 \u0631\u0642\u0645 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0648\u062A\u0631\u0642\u064A\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0629.");
        const bf = badField(segs, []);
        if (bf) return fail("FIELD", FIELD_REASON(bf));
        return OK();
      }
      function validateCensus(segs, msh, names) {
        const z = segs.find((s) => s[0] === "ZCN");
        if (!z) return fail("NO_ZCN", "\u0645\u0642\u0637\u0639 ZCN \u0646\u0627\u0642\u0635.");
        for (const n of ["EVN", "PV1"]) if (names.indexOf(n) < 0) return fail("SEGMENT", "\u0645\u0642\u0637\u0639 \u0646\u0627\u0642\u0635 (" + n + ").");
        if (!BATCH_ID.test(z[1] || "")) return fail("BATCH", "\u0631\u0642\u0645 \u062F\u0641\u0639\u0629 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 (ZCN-1) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        const event = censusEventOf(msh[8]);
        if (CENSUS_EVENTS.indexOf(z[3]) < 0) return fail("EVENT", "\u062D\u0631\u0643\u0629 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 (ZCN-3) \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629. \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u062E\u0645\u0651\u0646\u0647\u0627.");
        if (z[3] !== event) return fail("EVENT", "\u062D\u0631\u0643\u0629 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 (ZCN-3) \u0644\u0627 \u062A\u0637\u0627\u0628\u0642 \u0646\u0648\u0639 \u0627\u0644\u0631\u0633\u0627\u0644\u0629: ADT^A01 \u0644\u0644\u062F\u062E\u0648\u0644 \u0648ADT^A03 \u0644\u0644\u062E\u0631\u0648\u062C.");
        const mi = /^(\d{1,2})\/(\d{1,2})$/.exec(z[2] || "");
        if (!mi || !(Number(mi[1]) >= 1 && Number(mi[1]) <= Number(mi[2]) && Number(mi[2]) <= 40)) {
          return fail("INDEX", "\u062A\u0631\u0642\u064A\u0645 \u0627\u0644\u062D\u0631\u0643\u0629 (n/total) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        }
        if (msh[9] !== z[1] + "-" + mi[1]) return fail("CONTROL_ID", "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 (MSH-10) \u0644\u0627 \u064A\u0637\u0627\u0628\u0642 \u0631\u0642\u0645 \u0627\u0644\u062F\u0641\u0639\u0629 \u0648\u062A\u0631\u0642\u064A\u0645 \u0627\u0644\u062D\u0631\u0643\u0629.");
        const bf = badField(segs, [event === "ADMIT" ? "A01" : "A03"]);
        if (bf) return fail("FIELD", FIELD_REASON(bf));
        return OK();
      }
      function validateCancel(segs, msh, names) {
        const z = segs.find((s) => s[0] === "ZPC");
        if (!z) return fail("NO_ZPC", "\u0645\u0642\u0637\u0639 ZPC \u0646\u0627\u0642\u0635.");
        for (const n of ["EVN", "PV1"]) if (names.indexOf(n) < 0) return fail("SEGMENT", "\u0645\u0642\u0637\u0639 \u0646\u0627\u0642\u0635 (" + n + ").");
        if (!SIGNAL_ID.test(z[1] || "")) return fail("SIGNAL", "\u0631\u0642\u0645 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 (ZPC-1) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        if (CANCEL_REASONS.indexOf(z[2]) < 0) return fail("CANCEL_REASON", "\u0633\u0628\u0628 \u0627\u0644\u0625\u0644\u063A\u0627\u0621 (ZPC-2) \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u062E\u0645\u0651\u0646\u0647.");
        const by = z[3] === void 0 ? "" : z[3];
        if (z[2] === "UPDATE" ? !(SIGNAL_ID.test(by) && by !== z[1]) : by !== "") return fail("REPLACED_BY", "\u0631\u0642\u0645 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0627\u0644\u0628\u062F\u064A\u0644\u0629 (ZPC-3) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        if (msh[9] !== z[1] + "-X") return fail("CONTROL_ID", "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 (MSH-10) \u0644\u0627 \u064A\u0637\u0627\u0628\u0642 \u0631\u0642\u0645 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0627\u0644\u0645\u0644\u063A\u0627\u0629.");
        const bf = badField(segs, ["A27"]);
        if (bf) return fail("FIELD", FIELD_REASON(bf));
        return OK();
      }
      function validate(m, opts) {
        if (!m || !m.ok) return fail("NO_MSH", "\u0631\u0633\u0627\u0644\u0629 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645\u0629: \u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0642\u0637\u0639 MSH.");
        const segs = m.segs || [];
        const names = m.segments || [];
        if (!segs.length || segs[0][0] !== "MSH") return fail("NO_MSH", "\u0631\u0633\u0627\u0644\u0629 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645\u0629: \u064A\u062C\u0628 \u0623\u0646 \u062A\u0628\u062F\u0623 \u0628\u0645\u0642\u0637\u0639 MSH.");
        for (const n of names) {
          if (IDENTITY_SEGMENTS.indexOf(n) >= 0) return fail("IDENTITY", "\u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0641\u064A\u0647\u0627 \u0628\u064A\u0627\u0646\u0627\u062A \u0647\u0648\u064A\u0629 (" + n + "). \u062A\u0628\u064A\u0627\u0646 \u064A\u0642\u0628\u0644 \u0623\u0639\u062F\u0627\u062F\u064B\u0627 \u0641\u0642\u0637.");
        }
        const unexpected = (n) => fail("SEGMENT", "\u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0641\u064A\u0647\u0627 \u0645\u0642\u0637\u0639 \u063A\u064A\u0631 \u0645\u062A\u0648\u0642\u0639 (" + (/^[A-Z0-9]{3}$/.test(n) ? n : "\u061F") + "). \u062A\u0628\u064A\u0627\u0646 \u064A\u0642\u0628\u0644 \u0623\u0639\u062F\u0627\u062F\u064B\u0627 \u0641\u0642\u0637.");
        for (const n of names) if (ALL_SEGMENTS.indexOf(n) < 0) return unexpected(n);
        for (const n of ALL_SEGMENTS) {
          if (names.filter((x) => x === n).length > 1) return fail("SEGMENT", "\u0645\u0642\u0637\u0639 \u0645\u0643\u0631\u0631 (" + n + ").");
        }
        const msh = segs[0];
        if (msh[1] !== "^~\\&") return fail("FIELD", FIELD_REASON("MSH-2"));
        const kind = kindOf(msh[8]);
        if (!kind) {
          return fail("TYPE", "\u0646\u0648\u0639 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u063A\u064A\u0631 \u0645\u0642\u0628\u0648\u0644. \u062A\u0628\u064A\u0627\u0646 \u064A\u0642\u0628\u0644 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0627\u0644\u0645\u0633\u0628\u0642 (ADT^A14) \u0648\u0625\u0644\u063A\u0627\u0621\u0647 (ADT^A27^ADT_A21) \u0648\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A (SIU^S12^SIU_S12) \u0648\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 (ADT^A01^ADT_A01 \u0648ADT^A03^ADT_A03) \u0641\u0642\u0637.");
        }
        const rules = KIND_RULES[kind];
        for (const n of names) if (rules.segments.indexOf(n) < 0) return unexpected(n);
        if (!rules.senders.some((x) => x.app === msh[2] && x.fac === msh[3])) {
          const known = ALL_SENDERS.some((x) => x.app === msh[2] && x.fac === msh[3]);
          return fail("SENDER", known ? "\u062C\u0647\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0645\u0633\u062C\u0651\u0644\u0629\u060C \u0644\u0643\u0646\u0647\u0627 \u0644\u0627 \u062A\u0631\u0633\u0644 \u0647\u0630\u0627 \u0627\u0644\u0646\u0648\u0639 \u0645\u0646 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 (MSH-3/MSH-4)." : "\u062C\u0647\u0629 \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629 (MSH-3/MSH-4). \u062A\u0628\u064A\u0627\u0646 \u064A\u0642\u0628\u0644 \u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0645\u0646 \u062C\u0647\u0627\u062A \u0645\u0633\u062C\u0651\u0644\u0629 \u0641\u0642\u0637.");
        }
        if (msh[4] !== RECEIVER.app || msh[5] !== RECEIVER.fac) return fail("RECEIVER", "\u062C\u0647\u0629 \u0627\u0644\u0627\u0633\u062A\u0642\u0628\u0627\u0644 \u063A\u064A\u0631 \u0635\u062D\u064A\u062D\u0629 (MSH-5/MSH-6).");
        if (!msh[9]) return fail("CONTROL_ID", "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 (MSH-10) \u0646\u0627\u0642\u0635.");
        if (!SAFE_ID.test(msh[9])) return fail("CONTROL_ID", "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 (MSH-10) \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        if (kind === "prealert") return validatePrealert(segs, msh);
        if (kind === "orlist") {
          const clock = opts && opts.clock instanceof Date ? opts.clock : CLOCK;
          return validateOrList(segs, msh, clock);
        }
        if (kind === "prealert_cancel") return validateCancel(segs, msh, names);
        return validateCensus(segs, msh, names);
      }
      function ack(m, ok, at, reason) {
        const id = m && typeof m.controlId === "string" && SAFE_ID.test(m.controlId) ? m.controlId : "UNKNOWN";
        const app = (v) => typeof v === "string" && SAFE_APP.test(v) ? v : "";
        return [
          "MSH|^~\\&|TEBYAN|ICU-DEMO|" + app(m && m.sendApp) + "|" + app(m && m.sendFac) + "|" + ts(at) + "||ACK^" + triggerOf(m && m.type) + "^ACK|ACK-" + id + "|P|2.5",
          "MSA|" + (ok ? "AA" : "AR") + "|" + id + (ok ? "" : "|" + String(reason || "").replace(/[|\r\n^~\\&]/g, " "))
        ].join(SEG);
      }
      function parseAck(text) {
        const lines = String(text).split(/\r\n|\r|\n/);
        for (const l of lines) {
          if (l.startsWith("MSA|")) {
            const f = l.split("|");
            return { code: f[1] || null, controlId: f[2] || "", reason: f[3] || "" };
          }
        }
        return { code: null, controlId: "", reason: "" };
      }
      function safeSegmentNames(m) {
        return (m && m.segments || []).map((n) => /^[A-Z0-9]{3}$/.test(n) ? n : "???");
      }
      module.exports = {
        SEG,
        TRIAGES,
        TRIAGE_CODE,
        IDENTITY_SEGMENTS,
        ALLOWED_SEGMENTS,
        ALL_SEGMENTS,
        CAUSES,
        ETAS,
        OR_TYPES,
        CENSUS_EVENTS,
        SAFE_ID,
        SIGNAL_ID,
        LIST_ID,
        BATCH_ID,
        SENDERS,
        ALL_SENDERS,
        EMS_SENDER,
        HAKEEM_SENDER,
        RECEIVER,
        KIND_RULES,
        OR_WINDOW_MIN,
        CANCEL_REASONS,
        ts,
        wallStamp,
        parseWall,
        kindOf,
        censusEventOf,
        a14,
        a27,
        siu,
        adt,
        parse,
        validate,
        ack,
        parseAck,
        safeSegmentNames
      };
    }
  });

  // src/hl7/receiver.js
  var require_receiver = __commonJS({
    "src/hl7/receiver.js"(exports, module) {
      "use strict";
      init_globals();
      var fs = require_fs();
      var path = require_path_browserify();
      var msg = require_message();
      var { CLOCK } = require_clock();
      var { SAFE_ID } = msg;
      function slotOf(kind, m) {
        if (kind === "prealert") return "P|" + m.zpa.signalId + "#" + m.zpa.index;
        if (kind === "orlist") return "L|" + m.zor.listId + "#" + m.zor.index;
        if (kind === "prealert_cancel") return "X|" + m.zpc.signalId;
        return "C|" + m.zcn.batchId + "#" + m.zcn.index;
      }
      function hasBody(kind, m) {
        return kind === "prealert" && !!m.zpa || kind === "orlist" && !!m.zor || kind === "census" && !!m.zcn || kind === "prealert_cancel" && !!m.zpc;
      }
      function createReceiver({ inboxPath, onResult, now = () => /* @__PURE__ */ new Date(), clock = () => CLOCK }) {
        const seenControl = /* @__PURE__ */ new Set();
        const seenSlot = /* @__PURE__ */ new Set();
        const maxIds = { S: 0, L: 0, C: 0 };
        const st = { received: 0, accepted: 0, counted: 0, duplicates: 0, refused: 0 };
        function noteId(kind, m) {
          let x = null, key = null;
          if (kind === "prealert") {
            x = /^S(\d+)$/.exec(m.zpa.signalId);
            key = "S";
          } else if (kind === "orlist") {
            x = /^L(\d{3,5})$/.exec(m.zor.listId);
            key = "L";
          } else if (kind === "census") {
            x = /^C(\d{3,5})$/.exec(m.zcn.batchId);
            key = "C";
          }
          if (x) maxIds[key] = Math.max(maxIds[key], Number(x[1]));
        }
        fs.mkdirSync(path.dirname(inboxPath), { recursive: true });
        if (fs.existsSync(inboxPath)) {
          const lines = fs.readFileSync(inboxPath, "utf8").split(/\r\n|\r|\n/);
          const groups = [];
          for (const l of lines) {
            if (l.startsWith("MSH|")) groups.push([l]);
            else if (l.length && groups.length) groups[groups.length - 1].push(l);
          }
          for (const g of groups) {
            const m = msg.parse(g.join("\r"));
            const kind = m.ok ? msg.kindOf(m.type) : null;
            if (!kind || !hasBody(kind, m)) continue;
            seenControl.add(m.controlId);
            seenSlot.add(slotOf(kind, m));
            noteId(kind, m);
          }
        }
        const fd = fs.openSync(inboxPath, "a");
        function handle(raw) {
          raw = String(raw);
          const at = now();
          const m = msg.parse(raw);
          const v = msg.validate(m, { clock: clock() });
          const kind = m.ok ? msg.kindOf(m.type) : null;
          st.received++;
          if (!v.ok) {
            st.refused++;
            const controlId = SAFE_ID.test(m.controlId || "") ? m.controlId : null;
            if (onResult) {
              try {
                onResult({
                  at,
                  code: "AR",
                  counted: false,
                  duplicate: false,
                  controlId,
                  kind,
                  type: /^[A-Z0-9^_]{1,20}$/.test(m.type || "") ? m.type : null,
                  segments: msg.safeSegmentNames(m),
                  reason_code: v.code,
                  reason_ar: v.reason
                });
              } catch (e) {
              }
            }
            return msg.ack(m, false, at, v.reason);
          }
          fs.writeSync(fd, raw + "\n");
          fs.fsyncSync(fd);
          const slot = slotOf(kind, m);
          const duplicate = seenControl.has(m.controlId) || seenSlot.has(slot);
          const addedControl = !seenControl.has(m.controlId);
          const addedSlot = !seenSlot.has(slot);
          seenControl.add(m.controlId);
          seenSlot.add(slot);
          noteId(kind, m);
          const result = { at, code: "AA", counted: !duplicate, duplicate, controlId: m.controlId, type: m.type, kind, raw };
          if (kind === "prealert") {
            const z = m.zpa;
            Object.assign(result, { triage: z.triage, signalId: z.signalId, index: z.index, total: z.total, cause: z.cause, etaMin: z.etaMin });
          } else if (kind === "orlist") {
            const z = m.zor;
            Object.assign(result, { listId: z.listId, index: z.index, total: z.total, opType: z.opType, start: z.start, durationMin: z.durationMin });
          } else if (kind === "prealert_cancel") {
            const z = m.zpc;
            Object.assign(result, { signalId: z.signalId, cancelReason: z.reason, replacedBy: z.replacedBy || null });
          } else {
            const z = m.zcn;
            Object.assign(result, { batchId: z.batchId, index: z.index, total: z.total, event: z.event });
          }
          try {
            if (onResult) onResult(result);
          } catch (e) {
            if (addedControl) seenControl.delete(m.controlId);
            if (addedSlot) seenSlot.delete(slot);
            return msg.ack(m, false, at, typeof e.reason_ar === "string" ? e.reason_ar : "\u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0641\u064A \u062A\u0628\u064A\u0627\u0646\u060C \u0644\u0645 \u062A\u064F\u062D\u062A\u0633\u0628 \u0627\u0644\u0631\u0633\u0627\u0644\u0629.");
          }
          st.accepted++;
          if (duplicate) st.duplicates++;
          else st.counted++;
          return msg.ack(m, true, at);
        }
        return {
          handle,
          maxSignalNumber: () => maxIds.S,
          maxNumber: (prefix) => maxIds[prefix] || 0,
          stats: () => Object.assign({}, st),
          close: () => {
            try {
              fs.closeSync(fd);
            } catch (e) {
            }
          }
        };
      }
      module.exports = { createReceiver };
    }
  });

  // src/server/log.js
  var require_log = __commonJS({
    "src/server/log.js"(exports, module) {
      "use strict";
      init_globals();
      var fs = require_fs();
      var path = require_path_browserify();
      var { TZ_OFFSET_MIN } = require_engine();
      var ACTOR = "unauthenticated (SIMULATION)";
      var KEEP = 200;
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      function isoAmman(d) {
        const t = (d instanceof Date ? d : /* @__PURE__ */ new Date()).getTime();
        const off = Math.abs(TZ_OFFSET_MIN);
        const sign = TZ_OFFSET_MIN < 0 ? "-" : "+";
        return new Date(t + TZ_OFFSET_MIN * 6e4).toISOString().slice(0, 19) + sign + pad(Math.floor(off / 60)) + ":" + pad(off % 60);
      }
      function createLog(filePath) {
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        let seq = 0;
        let recent = [];
        if (fs.existsSync(filePath)) {
          for (const line of fs.readFileSync(filePath, "utf8").split(/\r\n|\r|\n/)) {
            if (!line.trim()) continue;
            let rec;
            try {
              rec = JSON.parse(line);
            } catch (e) {
              continue;
            }
            if (!rec || typeof rec !== "object" || !Number.isInteger(rec.seq)) continue;
            recent.push(rec);
            if (recent.length > KEEP * 2) recent = recent.slice(-KEEP);
            seq = Math.max(seq, rec.seq);
          }
          recent = recent.slice(-KEEP);
        }
        const fd = fs.openSync(filePath, "a");
        let closed = false;
        function append(event, details) {
          if (closed) throw new Error("log is closed");
          const rec = Object.assign({ seq: ++seq, at: isoAmman(/* @__PURE__ */ new Date()), actor: ACTOR, mode: "SIMULATION", event }, details || {});
          fs.writeSync(fd, JSON.stringify(rec) + "\n");
          fs.fsyncSync(fd);
          recent.push(rec);
          if (recent.length > KEEP) recent.shift();
          return rec;
        }
        function tail(n) {
          return n > 0 ? recent.slice(-n) : [];
        }
        function close() {
          if (closed) return;
          closed = true;
          try {
            fs.closeSync(fd);
          } catch (e) {
          }
        }
        return { append, tail, close };
      }
      module.exports = { createLog, isoAmman, ACTOR };
    }
  });

  // web/shims/crypto.js
  var require_crypto = __commonJS({
    "web/shims/crypto.js"(exports, module) {
      "use strict";
      init_globals();
      var { Buffer: Buffer3 } = require_buffer();
      function randomBytes(n) {
        const a = new Uint8Array(n);
        globalThis.crypto.getRandomValues(a);
        return Buffer3.from(a);
      }
      function randomInt(min, max) {
        if (max === void 0) {
          max = min;
          min = 0;
        }
        const span = max - min, a = new Uint32Array(1);
        globalThis.crypto.getRandomValues(a);
        return min + a[0] % span;
      }
      var K = new Uint32Array([
        1116352408,
        1899447441,
        3049323471,
        3921009573,
        961987163,
        1508970993,
        2453635748,
        2870763221,
        3624381080,
        310598401,
        607225278,
        1426881987,
        1925078388,
        2162078206,
        2614888103,
        3248222580,
        3835390401,
        4022224774,
        264347078,
        604807628,
        770255983,
        1249150122,
        1555081692,
        1996064986,
        2554220882,
        2821834349,
        2952996808,
        3210313671,
        3336571891,
        3584528711,
        113926993,
        338241895,
        666307205,
        773529912,
        1294757372,
        1396182291,
        1695183700,
        1986661051,
        2177026350,
        2456956037,
        2730485921,
        2820302411,
        3259730800,
        3345764771,
        3516065817,
        3600352804,
        4094571909,
        275423344,
        430227734,
        506948616,
        659060556,
        883997877,
        958139571,
        1322822218,
        1537002063,
        1747873779,
        1955562222,
        2024104815,
        2227730452,
        2361852424,
        2428436474,
        2756734187,
        3204031479,
        3329325298
      ]);
      function sha256(bytes2) {
        const l = bytes2.length, n = l + 9 + 63 >> 6 << 6, m = new Uint8Array(n);
        m.set(bytes2);
        m[l] = 128;
        const dv = new DataView(m.buffer);
        dv.setUint32(n - 4, l * 8 >>> 0);
        dv.setUint32(n - 8, Math.floor(l / 536870912));
        const H = new Uint32Array([1779033703, 3144134277, 1013904242, 2773480762, 1359893119, 2600822924, 528734635, 1541459225]);
        const W = new Uint32Array(64);
        const r = (x, k) => x >>> k | x << 32 - k;
        for (let o = 0; o < n; o += 64) {
          for (let i = 0; i < 16; i++) W[i] = dv.getUint32(o + i * 4);
          for (let i = 16; i < 64; i++) {
            const s0 = r(W[i - 15], 7) ^ r(W[i - 15], 18) ^ W[i - 15] >>> 3, s1 = r(W[i - 2], 17) ^ r(W[i - 2], 19) ^ W[i - 2] >>> 10;
            W[i] = W[i - 16] + s0 + W[i - 7] + s1 | 0;
          }
          let [a, b, c, d, e, f, g, h] = H;
          for (let i = 0; i < 64; i++) {
            const t1 = h + (r(e, 6) ^ r(e, 11) ^ r(e, 25)) + (e & f ^ ~e & g) + K[i] + W[i] | 0;
            const t2 = (r(a, 2) ^ r(a, 13) ^ r(a, 22)) + (a & b ^ a & c ^ b & c) | 0;
            h = g;
            g = f;
            f = e;
            e = d + t1 | 0;
            d = c;
            c = b;
            b = a;
            a = t1 + t2 | 0;
          }
          H[0] += a;
          H[1] += b;
          H[2] += c;
          H[3] += d;
          H[4] += e;
          H[5] += f;
          H[6] += g;
          H[7] += h;
        }
        const out = Buffer3.alloc(32);
        for (let i = 0; i < 8; i++) out.writeUInt32BE(H[i] >>> 0, i * 4);
        return out;
      }
      function createHash(alg) {
        if (String(alg).toLowerCase() !== "sha256") throw new Error("only sha256 in the browser build");
        const parts = [];
        const h = {
          update(d, enc) {
            parts.push(typeof d === "string" ? Buffer3.from(d, enc || "utf8") : Buffer3.from(d));
            return h;
          },
          digest(enc) {
            const b = sha256(Buffer3.concat(parts));
            return enc ? b.toString(enc) : b;
          }
        };
        return h;
      }
      module.exports = { randomBytes, randomInt, createHash };
    }
  });

  // src/sim/hakeem.js
  var require_hakeem = __commonJS({
    "src/sim/hakeem.js"(exports, module) {
      "use strict";
      init_globals();
      var crypto = require_crypto();
      var msg = require_message();
      var mllp = require_mllp();
      var { CLOCK } = require_clock();
      var SCRIPT = [
        { n: 1, type: "CARDIAC", hour: 8, minute: 0, duration_min: 240 },
        { n: 2, type: "NEURO", hour: 8, minute: 30, duration_min: 180 },
        { n: 3, type: "CARDIAC", hour: 10, minute: 0, duration_min: 240 },
        { n: 4, type: "NEURO", hour: 11, minute: 0, duration_min: 180 }
      ];
      var MAX_EVENTS = 20;
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      function scriptedOps(clock) {
        const c = clock instanceof Date ? clock : CLOCK;
        const day = msg.wallStamp(c).slice(0, 8);
        const y = Number(day.slice(0, 4)), mo = Number(day.slice(4, 6)), d = Number(day.slice(6, 8));
        const next = new Date(Date.UTC(y, mo - 1, d + 1));
        const ymd = "" + next.getUTCFullYear() + pad(next.getUTCMonth() + 1) + pad(next.getUTCDate());
        return SCRIPT.map((o) => ({ type: o.type, start: ymd + pad(o.hour) + pad(o.minute), durationMin: o.duration_min }));
      }
      function validateOrList(list) {
        const l = list || {};
        if (!msg.LIST_ID.test(String(l.listId))) return { ok: false, reason_ar: "\u0631\u0642\u0645 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
        if (!Array.isArray(l.ops) || l.ops.length < 1 || l.ops.length > 20) return { ok: false, reason_ar: "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u062D\u0645\u0644 \u0645\u0646 \u0639\u0645\u0644\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0625\u0644\u0649 20 \u0639\u0645\u0644\u064A\u0629." };
        for (const op of l.ops) {
          if (!op || !msg.OR_TYPES.some((t) => t.code === op.type)) return { ok: false, reason_ar: "\u0646\u0648\u0639 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641." };
          if (!msg.parseWall(op.start)) return { ok: false, reason_ar: "\u0645\u0648\u0639\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D: YYYYMMDDHHMM \u0628\u062A\u0648\u0642\u064A\u062A \u0639\u0645\u0651\u0627\u0646." };
          if (!Number.isInteger(op.durationMin) || op.durationMin < 30 || op.durationMin > 720) {
            return { ok: false, reason_ar: "\u0645\u062F\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0645\u0646 30 \u0625\u0644\u0649 720 \u062F\u0642\u064A\u0642\u0629." };
          }
        }
        return { ok: true, reason_ar: "" };
      }
      function buildOrList({ listId, ops, at }) {
        const total = ops.length;
        return ops.map((op, k) => {
          const index = k + 1;
          const controlId = listId + "-" + index;
          return { controlId, index, raw: msg.siu({ at, controlId, listId, index, total, opType: op.type, start: op.start, durationMin: op.durationMin }) };
        });
      }
      function validateCensus(c) {
        c = c || {};
        if (!msg.BATCH_ID.test(String(c.batchId))) return { ok: false, reason_ar: "\u0631\u0642\u0645 \u062F\u0641\u0639\u0629 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
        if (![c.admit, c.discharge].every((n) => Number.isInteger(n) && n >= 0 && n <= MAX_EVENTS)) {
          return { ok: false, reason_ar: "\u0639\u062F\u062F \u0627\u0644\u062F\u062E\u0648\u0644 \u0648\u0639\u062F\u062F \u0627\u0644\u062E\u0631\u0648\u062C \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0643\u0644 \u0645\u0646\u0647\u0645\u0627 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 0 \u0625\u0644\u0649 20." };
        }
        if (c.admit + c.discharge < 1) return { ok: false, reason_ar: "\u0623\u062F\u062E\u0644 \u062D\u0631\u0643\u0629 \u0648\u0627\u062D\u062F\u0629 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644: \u062F\u062E\u0648\u0644\u064B\u0627 \u0623\u0648 \u062E\u0631\u0648\u062C\u064B\u0627." };
        return { ok: true, reason_ar: "" };
      }
      function buildCensus({ batchId, admit, discharge, at }) {
        const events = [];
        for (let i = 0; i < admit; i++) events.push("ADMIT");
        for (let i = 0; i < discharge; i++) events.push("DISCHARGE");
        const total = events.length;
        return events.map((event, k) => {
          const index = k + 1;
          const controlId = batchId + "-" + index;
          return { controlId, index, event, raw: msg.adt({ at, controlId, batchId, index, total, event }) };
        });
      }
      async function sendBuilt(built, { port, timeoutMs }) {
        const replies = await mllp.request(built.map((b) => b.raw), { port, timeoutMs });
        return replies.map((r, i) => {
          const a = msg.parseAck(r);
          const o = { control_id: built[i].controlId, code: a.code };
          if (a.code === "AR") o.reason_ar = a.reason;
          return o;
        });
      }
      function invalid(v) {
        const e = new Error(v.reason_ar);
        e.code = "EINVAL";
        e.reason_ar = v.reason_ar;
        return e;
      }
      async function sendOrList(list, { port = 2575, timeoutMs = 5e3, at = /* @__PURE__ */ new Date() } = {}) {
        const v = validateOrList(list);
        if (!v.ok) throw invalid(v);
        const acks = await sendBuilt(buildOrList({ listId: list.listId, ops: list.ops, at }), { port, timeoutMs });
        return { list_id: list.listId, acks };
      }
      async function sendCensus(c, { port = 2575, timeoutMs = 5e3, at = /* @__PURE__ */ new Date() } = {}) {
        const v = validateCensus(c);
        if (!v.ok) throw invalid(v);
        const acks = await sendBuilt(buildCensus({ batchId: c.batchId, admit: c.admit, discharge: c.discharge, at }), { port, timeoutMs });
        return { batch_id: c.batchId, acks };
      }
      function cliId(prefix) {
        return prefix + String(crypto.randomInt(1e5, 1e6));
      }
      function cli(argv) {
        const usage = (m) => {
          process.stderr.write(m + "\n");
          process.exit(2);
        };
        const mode = argv[0];
        if (mode !== "orlist" && mode !== "census") usage("\u0627\u0644\u0627\u0633\u062A\u062E\u062F\u0627\u0645: hakeem.js orlist [--op TYPE,YYYYMMDDHHMM,MIN]... | hakeem.js census --admit N --discharge N  (--port, --list, --batch)");
        const known = mode === "orlist" ? ["--op", "--port", "--list"] : ["--admit", "--discharge", "--port", "--batch"];
        const o = { port: 2575, admit: 0, discharge: 0, ops: [], list: void 0, batch: void 0 };
        for (let i = 1; i < argv.length; i += 2) {
          const k = argv[i], val = argv[i + 1];
          if (!known.includes(k)) usage("\u062E\u064A\u0627\u0631 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A: " + known.join(" "));
          if (val === void 0) usage("\u0627\u0644\u062E\u064A\u0627\u0631 " + k + " \u064A\u062D\u062A\u0627\u062C \u0642\u064A\u0645\u0629.");
          if (k === "--op") {
            const p = /^([A-Z]+),(\d{12}),(\d{1,4})$/.exec(val);
            if (!p) usage("\u0627\u0644\u0639\u0645\u0644\u064A\u0629 \u062A\u064F\u0643\u062A\u0628 TYPE,YYYYMMDDHHMM,MIN \u0645\u062B\u0644 CARDIAC,202611270800,240");
            o.ops.push({ type: p[1], start: p[2], durationMin: Number(p[3]) });
          } else if (k === "--list" || k === "--batch") {
            o[k.slice(2)] = val;
          } else {
            if (!/^\d+$/.test(val)) usage("\u0627\u0644\u0642\u064A\u0645\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627: " + k);
            o[k.slice(2)] = Number(val);
          }
        }
        if (!(o.port >= 1 && o.port <= 65535)) usage("\u0631\u0642\u0645 \u0627\u0644\u0645\u0646\u0641\u0630 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        const at = /* @__PURE__ */ new Date();
        let job;
        if (mode === "orlist") {
          const list = { listId: o.list || cliId("L"), ops: o.ops.length ? o.ops : scriptedOps(CLOCK) };
          const v = validateOrList(list);
          if (!v.ok) usage(v.reason_ar);
          job = sendOrList(list, { port: o.port, at });
        } else {
          const c = { batchId: o.batch || cliId("C"), admit: o.admit, discharge: o.discharge };
          const v = validateCensus(c);
          if (!v.ok) usage(v.reason_ar);
          job = sendCensus(c, { port: o.port, at });
        }
        job.then((r) => {
          let aa = 0;
          for (const a of r.acks) {
            if (a.code === "AA") aa++;
            process.stdout.write(a.control_id + "  " + a.code + (a.reason_ar ? "  " + a.reason_ar : "") + "\n");
          }
          process.stdout.write("AA: " + aa + " of " + r.acks.length + "\n");
          process.exitCode = aa === r.acks.length ? 0 : 1;
        }, (e) => {
          if (e.code === "ECONNREFUSED") {
            process.stderr.write("connection refused (127.0.0.1:" + o.port + ") \xB7 \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644: \u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639 \u0623\u0648 \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u0639\u0645\u0644.\n");
          } else process.stderr.write(String(e.message) + "\n");
          process.exitCode = 3;
        });
      }
      module.exports = {
        SCRIPT,
        scriptedOps,
        validateOrList,
        buildOrList,
        sendOrList,
        validateCensus,
        buildCensus,
        sendCensus
      };
      if (__require.main === module) cli(process.argv.slice(2));
    }
  });

  // config/network.json
  var require_network = __commonJS({
    "config/network.json"(exports, module) {
      module.exports = {
        hospitals: [
          { id: "A", name_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0623", self: true, note_ar: "\u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629", travel_min: 0, kind: "given", source_ar: "\u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629: \u0623\u0631\u0642\u0627\u0645\u0647\u0627 \u0641\u064A \u062C\u062F\u0648\u0644 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A\u060C \u0648\u062A\u0648\u0642\u0639\u0647\u0627 \u0647\u0648 \u0646\u0641\u0633\u0647 \u0627\u0644\u0630\u064A \u0639\u0644\u0649 \u0634\u0627\u0634\u0629 \u0627\u0644\u0639\u0646\u0627\u064A\u0629" },
          { id: "B", name_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0628", self: false, travel_min: 12, capacity: 12, ratio: 2, rosterDay: 5, rosterEve: 5, rosterNight: 5, census: 10, admitsPerDay: 3, meanLosDays: 3.5, seed: 20261127, kind: "assumption", source_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636. \u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636." },
          { id: "C", name_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u062C", self: false, travel_min: 18, capacity: 24, ratio: 2, rosterDay: 11, rosterEve: 10, rosterNight: 10, census: 15, admitsPerDay: 4, meanLosDays: 3.5, seed: 20261128, kind: "assumption", source_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636. \u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636." },
          { id: "D", name_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u062F", self: false, travel_min: 25, capacity: 10, ratio: 2, rosterDay: 4, rosterEve: 4, rosterNight: 4, census: 8, admitsPerDay: 2.5, meanLosDays: 3, seed: 20261129, kind: "assumption", source_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636. \u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636." },
          { id: "E", name_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0647\u0640", self: false, travel_min: 35, capacity: 16, ratio: 2, rosterDay: 8, rosterEve: 7, rosterNight: 7, census: 11, admitsPerDay: 3, meanLosDays: 3.5, seed: 20261130, kind: "assumption", source_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636. \u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636." },
          { id: "F", name_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648", self: false, travel_min: 48, capacity: 8, ratio: 2, rosterDay: 4, rosterEve: 3, rosterNight: 3, census: 5, admitsPerDay: 1.5, meanLosDays: 3, seed: 20261131, kind: "assumption", source_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636. \u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636." }
        ]
      };
    }
  });

  // src/server/text.js
  var require_text = __commonJS({
    "src/server/text.js"(exports, module) {
      "use strict";
      init_globals();
      var { TZ_OFFSET_MIN } = require_engine();
      var WEEKDAYS_AR = ["\u0627\u0644\u0623\u062D\u062F", "\u0627\u0644\u0627\u062B\u0646\u064A\u0646", "\u0627\u0644\u062B\u0644\u0627\u062B\u0627\u0621", "\u0627\u0644\u0623\u0631\u0628\u0639\u0627\u0621", "\u0627\u0644\u062E\u0645\u064A\u0633", "\u0627\u0644\u062C\u0645\u0639\u0629", "\u0627\u0644\u0633\u0628\u062A"];
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      function amman(d) {
        const a = new Date(d.getTime() + TZ_OFFSET_MIN * 6e4);
        return { weekday: WEEKDAYS_AR[a.getUTCDay()], dmy: pad(a.getUTCDate()) + "/" + pad(a.getUTCMonth() + 1), hhmm: pad(a.getUTCHours()) + ":" + pad(a.getUTCMinutes()), hour: a.getUTCHours() };
      }
      function wallLabelAr(d) {
        const x = amman(d);
        return x.weekday + " " + x.dmy + " \xB7 " + x.hhmm;
      }
      function wallKey(d) {
        const x = amman(d);
        return x.dmy + " " + x.hhmm;
      }
      function bedsAr(n) {
        if (n === 1) return "\u0633\u0631\u064A\u0631 \u0648\u0627\u062D\u062F";
        if (n === 2) return "\u0633\u0631\u064A\u0631\u0627\u0646";
        if (n >= 3 && n <= 10) return n + " \u0623\u0633\u0631\u0651\u0629";
        if (n >= 11 && n <= 99) return n + " \u0633\u0631\u064A\u0631\u064B\u0627";
        return n + " \u0633\u0631\u064A\u0631";
      }
      function ratioAr(n) {
        if (n === 1) return "\u0645\u0645\u0631\u0636 \u0644\u0643\u0644 \u0633\u0631\u064A\u0631";
        if (n === 2) return "\u0645\u0645\u0631\u0636 \u0644\u0643\u0644 \u0633\u0631\u064A\u0631\u064A\u0646";
        if (n >= 3 && n <= 10) return "\u0645\u0645\u0631\u0636 \u0644\u0643\u0644 " + n + " \u0623\u0633\u0631\u0651\u0629";
        return "\u0645\u0645\u0631\u0636 \u0644\u0643\u0644 " + n + " \u0633\u0631\u064A\u0631\u064B\u0627";
      }
      function nursesAr(n) {
        if (n === 1) return "\u0645\u0645\u0631\u0636 \u0648\u0627\u062D\u062F";
        if (n === 2) return "\u0645\u0645\u0631\u0636\u0627\u0646";
        if (n >= 3 && n <= 10) return n + " \u0645\u0645\u0631\u0636\u064A\u0646";
        return n + " \u0645\u0645\u0631\u0636\u064B\u0627";
      }
      function statusAr(gap) {
        if (gap <= 0) return "\u0627\u0644\u0639\u062F\u062F \u064A\u0643\u0641\u064A";
        if (gap === 1) return "\u064A\u0646\u0642\u0635 \u0645\u0645\u0631\u0636 \u0648\u0627\u062D\u062F";
        if (gap === 2) return "\u064A\u0646\u0642\u0635 \u0645\u0645\u0631\u0636\u0627\u0646";
        if (gap <= 10) return "\u064A\u0646\u0642\u0635 " + gap + " \u0645\u0645\u0631\u0636\u064A\u0646";
        return "\u064A\u0646\u0642\u0635 " + gap + " \u0645\u0645\u0631\u0636\u064B\u0627";
      }
      function minutesAr(n) {
        if (n === 1) return "\u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u062D\u062F\u0629";
        if (n === 2) return "\u062F\u0642\u064A\u0642\u062A\u064A\u0646";
        if (n >= 3 && n <= 10) return n + " \u062F\u0642\u0627\u0626\u0642";
        return n + " \u062F\u0642\u064A\u0642\u0629";
      }
      var WEEKDAYS_EN = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
      var WEEKDAY_EN = {};
      WEEKDAYS_AR.forEach((w, i) => {
        WEEKDAY_EN[w] = WEEKDAYS_EN[i];
      });
      function weekdayEn(ar) {
        return WEEKDAY_EN[ar] || ar;
      }
      function wallLabelEn(d) {
        const a = new Date(d.getTime() + TZ_OFFSET_MIN * 6e4);
        return WEEKDAYS_EN[a.getUTCDay()] + " " + pad(a.getUTCDate()) + "/" + pad(a.getUTCMonth() + 1) + " \xB7 " + pad(a.getUTCHours()) + ":" + pad(a.getUTCMinutes());
      }
      var plural = (n, one, many) => n + " " + (n === 1 ? one : many);
      function bedsEn(n) {
        return plural(n, "bed", "beds");
      }
      function ratioEn(n) {
        return n === 1 ? "one nurse per bed" : "one nurse per " + n + " beds";
      }
      function nursesEn(n) {
        return plural(n, "nurse", "nurses");
      }
      function statusEn(gap) {
        return gap <= 0 ? "Enough nurses" : "Short by " + plural(gap, "nurse", "nurses");
      }
      function minutesEn(n) {
        return plural(n, "minute", "minutes");
      }
      var CAUSE_EN = { FIRE: "Fire", RTA: "Road traffic collision", COLLAPSE: "Building collapse", HAZMAT: "Gas leak / hazardous materials", OTHER: "Other" };
      var OR_TYPE_EN = { CARDIAC: "Heart surgery", NEURO: "Brain surgery" };
      module.exports = {
        WEEKDAYS_AR,
        WEEKDAYS_EN,
        amman,
        wallLabelAr,
        wallLabelEn,
        wallKey,
        weekdayEn,
        bedsAr,
        ratioAr,
        nursesAr,
        statusAr,
        minutesAr,
        bedsEn,
        ratioEn,
        nursesEn,
        statusEn,
        minutesEn,
        CAUSE_EN,
        OR_TYPE_EN
      };
    }
  });

  // src/server/network.js
  var require_network2 = __commonJS({
    "src/server/network.js"(exports, module) {
      "use strict";
      init_globals();
      var engine = require_engine();
      var CONFIG = require_network();
      var { amman, bedsAr, minutesAr, bedsEn, minutesEn, weekdayEn } = require_text();
      var ROOM_MIN = 2;
      var BANDS = [
        { key: "room", label_ar: "\u0645\u062A\u0633\u0639", rule_ar: "\u0633\u0631\u064A\u0631\u0627\u0646 \u0641\u0627\u0631\u063A\u0627\u0646 \u0623\u0648 \u0623\u0643\u062B\u0631", label_en: "Room", rule_en: "two free beds or more" },
        { key: "tight", label_ar: "\u0636\u064A\u0642", rule_ar: "\u0635\u0641\u0631 \u0623\u0648 \u0633\u0631\u064A\u0631 \u0648\u0627\u062D\u062F", label_en: "Tight", rule_en: "zero or one free bed" },
        { key: "short", label_ar: "\u0639\u062C\u0632", rule_ar: "\u0623\u0642\u0644 \u0645\u0646 \u0635\u0641\u0631", label_en: "Short", rule_en: "below zero" }
      ];
      var HORIZON_KEYS = ["h24", "h48", "h72"];
      var HORIZON_LABELS = { now: "\u0627\u0644\u0622\u0646", h24: "\u0628\u0639\u062F 24 \u0633\u0627\u0639\u0629", h48: "\u0628\u0639\u062F 48 \u0633\u0627\u0639\u0629", h72: "\u0628\u0639\u062F 72 \u0633\u0627\u0639\u0629" };
      var HORIZON_LABELS_EN = { now: "Now", h24: "In 24 hours", h48: "In 48 hours", h72: "In 72 hours" };
      var NOTE_AR = "\u062A\u0648\u062C\u064A\u0647 \u0627\u0644\u0625\u0633\u0639\u0627\u0641 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0646\u0627\u0633\u0628 \u0642\u0628\u0644 \u0623\u0646 \u064A\u063A\u0627\u062F\u0631 \u0645\u0648\u0642\u0639 \u0627\u0644\u062D\u0627\u062F\u062B \u0647\u062F\u0641 \u064A\u062D\u062A\u0627\u062C \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A\u060C \u0648\u0644\u0645 \u064A\u064F\u0628\u0646\u064E.";
      var NOTE_EN = "Telling the ambulance where to go before it leaves the scene is a goal that needs Civil Defence, and is not built.";
      var NUM_FIELDS = ["capacity", "ratio", "rosterDay", "rosterEve", "rosterNight", "census", "admitsPerDay", "meanLosDays", "seed"];
      var INT_FIELDS = ["capacity", "ratio", "rosterDay", "rosterEve", "rosterNight", "census", "seed"];
      var SELF_KEYS = ["id", "name_ar", "self", "note_ar", "travel_min", "kind", "source_ar"];
      var OTHER_KEYS = ["id", "name_ar", "self", "travel_min"].concat(NUM_FIELDS, ["kind", "source_ar"]);
      var LABELS = { travel_min: "\u0645\u062F\u0629 \u0627\u0644\u0646\u0642\u0644 \u0645\u0646 \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 (\u062F\u0642\u064A\u0642\u0629)", census: "\u0645\u0631\u0636\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0641\u064A \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0639\u0631\u0636" };
      var ARABIC = /[؀-ۿ]/;
      function metaOf(key) {
        return engine.META.find((m) => m.key === key);
      }
      function labelOf(key) {
        return LABELS[key] || metaOf(key).label;
      }
      function validateNetwork(cfg) {
        const bad = (m) => {
          throw new Error("network.json: " + m);
        };
        if (!cfg || typeof cfg !== "object" || Array.isArray(cfg)) bad("not an object");
        if (Object.keys(cfg).length !== 1 || !Array.isArray(cfg.hospitals)) bad('must hold exactly one key, "hospitals", an array');
        const list = cfg.hospitals;
        if (list.length < 2 || list.length > 26) bad("needs 2 to 26 hospitals");
        const ids = /* @__PURE__ */ new Set();
        let selfs = 0;
        list.forEach((h, i) => {
          const at = "hospital " + (i + 1) + ": ";
          if (!h || typeof h !== "object" || Array.isArray(h)) bad(at + "not an object");
          if (typeof h.self !== "boolean") bad(at + '"self" must be true or false');
          const want = h.self ? SELF_KEYS : OTHER_KEYS;
          Object.keys(h).forEach((k) => {
            if (want.indexOf(k) < 0) bad(at + "unexpected field " + k);
          });
          want.forEach((k) => {
            if (!Object.prototype.hasOwnProperty.call(h, k)) bad(at + "missing field " + k);
          });
          if (typeof h.id !== "string" || !/^[A-Z]$/.test(h.id) || ids.has(h.id)) bad(at + "id must be one unique capital letter");
          ids.add(h.id);
          for (const k of ["name_ar", "source_ar"].concat(h.self ? ["note_ar"] : [])) {
            if (typeof h[k] !== "string" || !h[k].trim() || !ARABIC.test(h[k])) bad(at + k + " must be Arabic text");
          }
          if (engine.KINDS.indexOf(h.kind) < 0) bad(at + "bad kind " + h.kind);
          if (!Number.isInteger(h.travel_min) || h.travel_min < 0 || h.travel_min > 240) bad(at + "travel_min must be a whole number from 0 to 240");
          if (h.self) {
            selfs++;
            if (h.travel_min !== 0) bad(at + "this ICU has travel_min 0");
            return;
          }
          if (h.travel_min < 1) bad(at + "another hospital is at least 1 minute away");
          NUM_FIELDS.forEach((k) => {
            const m = metaOf(k), v = h[k];
            if (typeof v !== "number" || !isFinite(v)) bad(at + k + " is not a number");
            if (INT_FIELDS.indexOf(k) >= 0 && !Number.isInteger(v)) bad(at + k + " must be a whole number");
            if (v < m.min || v > m.max) bad(at + k + " outside the params.json range " + m.min + ".." + m.max);
          });
        });
        if (selfs !== 1) bad("exactly one hospital must be this ICU (self: true)");
      }
      validateNetwork(CONFIG);
      function bandOf(free) {
        return free >= ROOM_MIN ? "room" : free >= 0 ? "tight" : "short";
      }
      function bedsNeeded(p80) {
        return Math.ceil(p80 - 1e-9);
      }
      function cell(key, staffed, p80, row) {
        const free = staffed - bedsNeeded(p80);
        const c = { key, free, band: bandOf(free), p80, staffed_beds: staffed };
        if (row) {
          c.free_p10 = staffed - bedsNeeded(row.p10);
          c.free_p50 = staffed - bedsNeeded(row.p50);
          c.free_p80 = free;
          c.p_no_free = row.pNoFree;
        } else {
          c.free_p10 = free;
          c.free_p50 = free;
          c.free_p80 = free;
          c.p_no_free = free <= 0 ? 100 : 0;
        }
        return c;
      }
      function nowShiftHour(clock) {
        const h = amman(clock).hour;
        return h >= 23 || h < 7 ? 23 : h >= 15 ? 15 : 7;
      }
      function horizonIndexes(shifts) {
        const out = [];
        shifts.forEach((s, i) => {
          if (s.hour === 7 && out.length < HORIZON_KEYS.length) out.push(i);
        });
        return out;
      }
      function compute({ main, censusNow, clock, censusIn, futures }) {
        const t0 = performance.now();
        const idx = horizonIndexes(main.shifts);
        const nowHour = nowShiftHour(clock);
        const horizons = [{ key: "now", label_ar: HORIZON_LABELS.now, label_en: HORIZON_LABELS_EN.now, shift_key: null, shift_label_ar: null, shift_label_en: null }].concat(idx.map((i, k) => {
          const s = main.shifts[i];
          return {
            key: HORIZON_KEYS[k],
            label_ar: HORIZON_LABELS[HORIZON_KEYS[k]],
            label_en: HORIZON_LABELS_EN[HORIZON_KEYS[k]],
            shift_key: s.dmy + " " + s.start,
            shift_label_ar: s.weekday + " " + s.dmy + " \xB7 " + s.start,
            shift_label_en: weekdayEn(s.weekday) + " " + s.dmy + " \xB7 " + s.start
          };
        }));
        const hospitals = CONFIG.hospitals.map((h) => {
          let p, r, census;
          if (h.self) {
            p = main.params;
            r = main;
            census = censusNow;
          } else {
            census = h.census + (censusIn && censusIn[h.id] || 0);
            r = engine.forecast({
              capacity: h.capacity,
              ratio: h.ratio,
              rosterDay: h.rosterDay,
              rosterEve: h.rosterEve,
              rosterNight: h.rosterNight,
              census,
              admitsPerDay: h.admitsPerDay,
              meanLosDays: h.meanLosDays,
              futures,
              seed: h.seed
            }, [], null, clock, null);
            p = r.params;
          }
          const staffedNow = Math.min(p.capacity, engine.rosterFor(p, nowHour) * p.ratio);
          const cells = [cell("now", staffedNow, census)];
          idx.forEach((i, k) => {
            const s = r.shifts[i];
            cells.push(cell(HORIZON_KEYS[k], s.staffedBeds, s.plan, s));
          });
          const assumptions = [{ key: "travel_min", label_ar: labelOf("travel_min"), value: h.travel_min }].concat(NUM_FIELDS.map((k) => ({
            // This ICU shows the session's settings (units and rosters can change per session), and the demo's starting census.
            key: k,
            label_ar: labelOf(k),
            value: h.self ? k === "census" ? engine.PARAMS.census : p[k] : h[k]
          })));
          return {
            id: h.id,
            name_ar: h.name_ar,
            name_en: "Hospital " + h.id,
            self: h.self,
            note_ar: h.self ? h.note_ar : null,
            note_en: h.self ? "This ICU" : null,
            travel_min: h.travel_min,
            capacity: p.capacity,
            census_now: census,
            kind: h.kind,
            source_ar: h.source_ar,
            source_en: h.self ? "This ICU: its numbers are the same forecast as on the ICU screen." : "A fictional hospital for the demo. Every number is an assumption.",
            cells,
            assumptions
          };
        });
        return {
          futures,
          ms: Math.round(performance.now() - t0),
          horizons,
          bands: BANDS.map((b) => Object.assign({}, b)),
          hospitals,
          note_ar: NOTE_AR,
          note_en: NOTE_EN
        };
      }
      function cellOf(h, key) {
        return h.cells.find((c) => c.key === key);
      }
      function suggest(hospitals) {
        const self = hospitals.find((h) => h.self);
        if (!self) return null;
        const fNow = cellOf(self, "now").free;
        const h24 = cellOf(self, "h24");
        if (!h24) return null;
        const f24 = h24.free;
        if (Math.min(fNow, f24) > 0) return null;
        const horizon = f24 < fNow ? "h24" : "now";
        const f = horizon === "h24" ? f24 : fNow;
        const target = hospitals.filter((h) => !h.self && cellOf(h, "now").band === "room" && cellOf(h, "h24") && cellOf(h, "h24").band === "room").sort((x, y) => x.travel_min - y.travel_min || (x.id < y.id ? -1 : x.id > y.id ? 1 : 0))[0];
        if (!target) return null;
        const when = HORIZON_LABELS[horizon];
        const lead = f === 0 ? "\u0644\u0627 \u0633\u0631\u064A\u0631 \u0641\u0627\u0631\u063A\u064B\u0627 \u0645\u0639 \u0645\u0645\u0631\u0636 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 " + when + " (0)" : "\u064A\u0646\u0642\u0635 \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 " + bedsAr(-f) + " \u0645\u0639 \u0645\u0645\u0631\u0636 " + when + " (" + f + ")";
        const reason = lead + "\u060C \u0648\u0644\u062F\u0649 " + target.name_ar + " \u0645\u0643\u0627\u0646 \u0627\u0644\u0622\u0646 (" + cellOf(target, "now").free + ") \u0648\u0628\u0639\u062F 24 \u0633\u0627\u0639\u0629 (" + cellOf(target, "h24").free + ")\u060C \u0648\u064A\u0628\u0639\u062F " + minutesAr(target.travel_min) + ".";
        const whenEn = HORIZON_LABELS_EN[horizon].toLowerCase();
        const leadEn = f === 0 ? "This ICU has no free staffed bed " + whenEn + " (0)" : "This ICU is short of " + bedsEn(-f) + " with a nurse " + whenEn + " (" + f + ")";
        const reasonEn = leadEn + ", and Hospital " + target.id + " has room now (" + cellOf(target, "now").free + ") and in 24 hours (" + cellOf(target, "h24").free + "), " + minutesEn(target.travel_min) + " away.";
        return {
          from: self.id,
          to: target.id,
          to_name_ar: target.name_ar,
          to_name_en: "Hospital " + target.id,
          count: 1,
          travel_min: target.travel_min,
          horizon,
          reason_ar: reason,
          reason_en: reasonEn
        };
      }
      module.exports = { CONFIG, BANDS, ROOM_MIN, NOTE_AR, validateNetwork, bandOf, compute, suggest, nowShiftHour, horizonIndexes };
    }
  });

  // config/calls.json
  var require_calls = __commonJS({
    "config/calls.json"(exports, module) {
      module.exports = {
        about: "The four radio calls of TEBYAN_NIGHT_BUILD.md \xA77.1 as counts only: what the Civil Defence parser extracts and what the What-if page can add. The words of the calls never reach Tebyan; they live on the Civil Defence side (console/audio/calls.json, src/sim/ems/).",
        calls: [
          { n: 1, stage: true, cause: "FIRE", red: 2, yellow: 3, green: 1, eta_min: 30 },
          { n: 2, stage: false, cause: "RTA", red: 1, yellow: 2, green: 1, eta_min: 15 },
          { n: 3, stage: false, cause: "COLLAPSE", red: 3, yellow: 4, green: 2, eta_min: 45 },
          { n: 4, stage: false, cause: "HAZMAT", red: 0, yellow: 1, green: 2, eta_min: 60 }
        ]
      };
    }
  });

  // config/nurse-pool.json
  var require_nurse_pool = __commonJS({
    "config/nurse-pool.json"(exports, module) {
      module.exports = {
        about: "Fix plan \xA75: a fictional nurse pool for the assignment step. IDs and qualifications only, never names. A nurse is eligible for the ICU when the qualification says so.",
        quals: {
          icu: { label_ar: "\u062A\u0645\u0631\u064A\u0636 \u0639\u0646\u0627\u064A\u0629 \u062D\u062B\u064A\u062B\u0629", label_en: "ICU nursing", eligible: true },
          general: { label_ar: "\u062A\u0645\u0631\u064A\u0636 \u0639\u0627\u0645", label_en: "General nursing", eligible: false }
        },
        pools: {
          pool: { label_ar: "\u0645\u062C\u0645\u0639 \u0627\u0644\u062A\u0645\u0631\u064A\u0636", label_en: "Nursing pool" },
          reserve: { label_ar: "\u0627\u062D\u062A\u064A\u0627\u0637 \u0627\u0644\u0639\u0646\u0627\u064A\u0629", label_en: "ICU reserve" },
          overtime: { label_ar: "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644 \u0627\u0644\u0625\u0636\u0627\u0641\u064A", label_en: "Overtime list" },
          ward: { label_ar: "\u0627\u0644\u0623\u0642\u0633\u0627\u0645 \u0627\u0644\u062F\u0627\u062E\u0644\u064A\u0629", label_en: "Inpatient wards" }
        },
        nurses: [
          { id: "N-014", qual: "icu", pool: "pool" },
          { id: "N-021", qual: "icu", pool: "pool" },
          { id: "N-027", qual: "icu", pool: "reserve" },
          { id: "N-033", qual: "icu", pool: "pool" },
          { id: "N-038", qual: "icu", pool: "reserve" },
          { id: "N-042", qual: "icu", pool: "overtime" },
          { id: "N-047", qual: "general", pool: "ward" },
          { id: "N-052", qual: "icu", pool: "overtime" },
          { id: "N-058", qual: "general", pool: "pool" },
          { id: "N-063", qual: "icu", pool: "pool" }
        ]
      };
    }
  });

  // src/server/state.js
  var require_state = __commonJS({
    "src/server/state.js"(exports, module) {
      "use strict";
      init_globals();
      var fs = require_fs();
      var path = require_path_browserify();
      var engine = require_engine();
      var message = require_message();
      var hakeem = require_hakeem();
      var network = require_network2();
      var text = require_text();
      var { isoAmman } = require_log();
      var { CLOCK, CLOCK_ISO } = require_clock();
      var CALLS = require_calls().calls;
      var NURSE_POOL = require_nurse_pool();
      var { bedsAr, ratioAr, nursesAr, statusAr } = text;
      var PARTIAL_MS = 400;
      var FEED_CUT_REASON = "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639\u060C \u0641\u0644\u0627 \u064A\u0642\u0628\u0644 \u062A\u0628\u064A\u0627\u0646 \u062A\u0646\u0628\u064A\u0647\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \u062D\u062A\u0649 \u064A\u0639\u0648\u062F.";
      var FEED_CUT_REASON_EN = "The Hakeem feed is cut, so Tebyan accepts no new signals until it is back.";
      var UNIT_KEYS = ["capacity", "ratio", "rosterDay", "rosterEve", "rosterNight"];
      var DEFAULT_SETTINGS = Object.freeze({
        level: engine.PARAMS.level,
        warn: 25,
        urgent: 40,
        capacity: engine.PARAMS.capacity,
        ratio: engine.PARAMS.ratio,
        rosterDay: engine.PARAMS.rosterDay,
        rosterEve: engine.PARAMS.rosterEve,
        rosterNight: engine.PARAMS.rosterNight
      });
      var LEVELS = [0.75, 0.8, 0.9];
      var r1 = (x) => Math.round(x * 10) / 10;
      var FEED_CUT_EN_SHORT = "The Hakeem feed is cut.";
      var OPEN_REQ = ["approved", "assigned"];
      var HELD_REQ = ["approved", "assigned", "confirmed", "on_shift"];
      var DONE_REQ = ["confirmed", "on_shift"];
      var REQ_NOTE = {
        pending: ["\u0637\u0644\u0628 \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A", "Extra nurse requested"],
        approved: ["\u0645\u0648\u0627\u0641\u0642\u0629: \u0627\u0644\u062A\u063A\u0637\u064A\u0629 \u0645\u062E\u0637\u0637\u0629 \u062D\u062A\u0649 \u064A\u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641", "Approved: planned cover until the assignment is confirmed"],
        declined: ["\u0631\u064F\u0641\u0636 \u0627\u0644\u0637\u0644\u0628", "Request declined"],
        assigned: ["\u062E\u064F\u0635\u0651\u0635 \u0645\u0645\u0631\u0636 \u0645\u0624\u0647\u0644", "A qualified nurse was assigned"],
        confirmed: ["\u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0648\u0627\u0631\u062A\u0641\u0639 \u0627\u0644\u062C\u062F\u0648\u0644", "Assignment confirmed: the roster is raised"],
        on_shift: ["\u0628\u0627\u0634\u0631 \u0627\u0644\u0645\u0645\u0631\u0636 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629", "The nurse started the shift"],
        cancelled: ["\u0623\u064F\u0644\u063A\u064A \u0627\u0644\u0637\u0644\u0628", "Request cancelled"]
      };
      var STAGES = ["proposed", "awaiting_receiver", "accepted", "awaiting_transport", "departed", "arrived", "complete", "cancelled"];
      var STAGE_NEXT = {
        proposed: ["awaiting_receiver", "cancelled"],
        awaiting_receiver: ["accepted", "cancelled"],
        accepted: ["awaiting_transport", "cancelled"],
        awaiting_transport: ["departed", "cancelled"],
        departed: ["arrived"],
        arrived: ["complete"],
        complete: [],
        cancelled: []
      };
      var STAGE_LABEL = {
        proposed: ["\u0645\u0642\u062A\u0631\u062D", "Proposed"],
        awaiting_receiver: ["\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0628\u0648\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644", "Awaiting the receiving hospital"],
        accepted: ["\u0645\u0642\u0628\u0648\u0644 \u0648\u0645\u062D\u062C\u0648\u0632", "Accepted and reserved"],
        awaiting_transport: ["\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0646\u0642\u0644", "Awaiting transport"],
        departed: ["\u063A\u0627\u062F\u0631", "Departed"],
        arrived: ["\u0648\u0635\u0644", "Arrived"],
        complete: ["\u0645\u0643\u062A\u0645\u0644", "Complete"],
        cancelled: ["\u0645\u0644\u063A\u0649", "Cancelled"]
      };
      var IN_FLIGHT = ["proposed", "awaiting_receiver", "accepted", "awaiting_transport"];
      var MOVED = ["departed", "arrived", "complete"];
      var OR_CORRECTION_REASONS = ["entry_error", "or_update", "late_cancel"];
      var HISTORY_KEEP = 8;
      var SELF_HOSPITAL = network.CONFIG.hospitals.find((h) => h.self);
      var SIGNAL_MISMATCH = "\u0628\u064A\u0627\u0646\u0627\u062A \u0647\u0630\u0647 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0644\u0627 \u062A\u0637\u0627\u0628\u0642 \u0631\u0633\u0627\u0626\u0644 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0646\u0641\u0633\u0647\u0627.";
      var LIST_MISMATCH = "\u0628\u064A\u0627\u0646\u0627\u062A \u0647\u0630\u0647 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0644\u0627 \u062A\u0637\u0627\u0628\u0642 \u0631\u0633\u0627\u0626\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0646\u0641\u0633\u0647\u0627.";
      var BATCH_MISMATCH = "\u0628\u064A\u0627\u0646\u0627\u062A \u0647\u0630\u0647 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0644\u0627 \u062A\u0637\u0627\u0628\u0642 \u0631\u0633\u0627\u0626\u0644 \u062F\u0641\u0639\u0629 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0646\u0641\u0633\u0647\u0627.";
      var CENSUS_NEGATIVE = "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0625\u062E\u0631\u0627\u062C \u0645\u0631\u0636\u0649 \u0623\u0643\u062B\u0631 \u0645\u0646 \u0627\u0644\u0645\u0648\u062C\u0648\u062F\u064A\u0646 \u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629.";
      var CENSUS_TOO_HIGH = "\u0639\u062F\u062F \u0627\u0644\u0645\u0631\u0636\u0649 \u064A\u062A\u062C\u0627\u0648\u0632 \u0645\u0627 \u064A\u0642\u0628\u0644\u0647 \u0627\u0644\u0646\u0645\u0648\u0630\u062C.";
      var CENSUS_BASE = engine.PARAMS.census;
      var CENSUS_MAX = engine.META.find((m) => m.key === "census").max;
      var SEGMENTS_OF = { prealert: ["MSH", "EVN", "PV1", "ZPA"], orlist: ["MSH", "ZOR"], census: ["MSH", "EVN", "PV1", "ZCN"], prealert_cancel: ["MSH", "EVN", "PV1", "ZPC"] };
      var SIGNAL_UNKNOWN = "\u0644\u0627 \u062A\u0648\u062C\u062F \u0625\u0634\u0627\u0631\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645 \u0644\u0625\u0644\u063A\u0627\u0626\u0647\u0627.";
      var SIGNAL_CLOSED = "\u0633\u064F\u062C\u0651\u0644 \u0648\u0635\u0648\u0644 \u0647\u0630\u0647 \u0627\u0644\u0625\u0634\u0627\u0631\u0629\u060C \u0641\u0644\u0627 \u062A\u064F\u0644\u063A\u0649.";
      var OR_TYPE_AR = {};
      var OR_Q = {};
      message.OR_TYPES.forEach((t) => {
        OR_TYPE_AR[t.code] = t.label_ar;
        OR_Q[t.code] = engine.M6[t.q_key];
      });
      function pad(n) {
        return (n < 10 ? "0" : "") + n;
      }
      var finite = (l, keys) => l && typeof l === "object" && keys.every((k) => typeof l[k] === "number" && isFinite(l[k]));
      function validLedger(l) {
        return finite(l, ["a", "b", "calls", "reported", "arrived"]) && l.a > 0 && l.b > 0;
      }
      function validOrLedger(l) {
        return finite(l, ["a", "b", "lists", "booked", "cancelled"]) && l.a > 0 && l.b > 0;
      }
      function createState({ dataDir, log, onChange }) {
        fs.mkdirSync(dataDir, { recursive: true });
        const ledgerPath = path.join(dataDir, "ledger.json");
        const orLedgerPath = path.join(dataDir, "or-ledger.json");
        let version = 1;
        let signals = [];
        let hl7Recent = [];
        let feedConnected = true;
        let feedChangedAt = isoAmman(/* @__PURE__ */ new Date());
        let lastMessageAt = null;
        let forecast = null;
        let previous = null;
        let decisions = null;
        const lastIssued = { S: 0, L: 0, C: 0 };
        let requests = [];
        let extras = {};
        let lastRequestNo = 0;
        let timer = null;
        let partialReason = null;
        let notifyScheduled = false;
        let clock = CLOCK;
        let ledger = loadLedger();
        let census = { admitted: 0, discharged: 0, transferred_out: 0 };
        let censusUpdates = [];
        let orLists = [];
        let orLedger = loadOrLedger();
        let net = null;
        let transfers = [];
        let suggestion = null;
        let suppressedKey = null;
        let censusIn = {};
        let lastTransferNo = 0;
        let settings = Object.assign({}, DEFAULT_SETTINGS);
        let alerts = [];
        let lastAlertNo = 0;
        let contrib = null;
        let previousPaths = null;
        const runs = /* @__PURE__ */ new Map();
        let lastRun = null;
        let planningPreview = null;
        let lastDataAt = null;
        let engineRunAt = null;
        function loadLedger() {
          try {
            const l = JSON.parse(fs.readFileSync(ledgerPath, "utf8"));
            if (validLedger(l)) return { a: l.a, b: l.b, calls: l.calls, reported: l.reported, arrived: l.arrived };
          } catch (e) {
          }
          return engine.ledgerInit({});
        }
        function loadOrLedger() {
          try {
            const l = JSON.parse(fs.readFileSync(orLedgerPath, "utf8"));
            if (validOrLedger(l)) return { a: l.a, b: l.b, lists: l.lists, booked: l.booked, cancelled: l.cancelled };
          } catch (e) {
          }
          return engine.orLedgerInit();
        }
        function writeAtomic(file, obj) {
          const tmp = file + ".tmp";
          const fd = fs.openSync(tmp, "w");
          try {
            fs.writeSync(fd, JSON.stringify(obj));
            fs.fsyncSync(fd);
          } finally {
            fs.closeSync(fd);
          }
          fs.renameSync(tmp, file);
        }
        function saveLedger() {
          writeAtomic(ledgerPath, ledger);
        }
        function saveOrLedger() {
          writeAtomic(orLedgerPath, orLedger);
        }
        function bump() {
          version++;
          if (onChange && !notifyScheduled) {
            notifyScheduled = true;
            setImmediate(() => {
              notifyScheduled = false;
              try {
                onChange(version);
              } catch (e) {
              }
            });
          }
        }
        function cancelTimer() {
          if (timer) {
            clearTimeout(timer);
            timer = null;
          }
        }
        function partial(reason) {
          cancelTimer();
          partialReason = reason;
          timer = setTimeout(() => {
            timer = null;
            recompute(partialReason);
          }, PARTIAL_MS);
          if (timer.unref) timer.unref();
        }
        function nextId(prefix, receiverMax) {
          const n = Math.max(Number(receiverMax) || 0, lastIssued[prefix]) + 1;
          lastIssued[prefix] = n;
          return prefix + String(n).padStart(3, "0");
        }
        function nextSignalId(receiverMax) {
          return nextId("S", receiverMax);
        }
        function censusNow() {
          return CENSUS_BASE + census.admitted - census.discharged - census.transferred_out;
        }
        function stateRefusal(kind, r) {
          if (kind === "prealert") {
            const ex = signals.find((s) => s.id === r.signalId);
            if (ex && (ex.total !== r.total || ex.cause !== r.cause || ex.eta_min !== r.etaMin)) return { code: "SIGNAL_MISMATCH", reason_ar: SIGNAL_MISMATCH };
          } else if (kind === "orlist") {
            const ex = orLists.find((l) => l.id === r.listId);
            if (ex && ex.total !== r.total) return { code: "LIST_MISMATCH", reason_ar: LIST_MISMATCH };
          } else if (kind === "census") {
            const ex = censusUpdates.find((b) => b.id === r.batchId);
            if (ex && ex.total !== r.total) return { code: "BATCH_MISMATCH", reason_ar: BATCH_MISMATCH };
            if (r.event === "DISCHARGE" && censusNow() < 1) return { code: "CENSUS_NEGATIVE", reason_ar: CENSUS_NEGATIVE };
            if (r.event === "ADMIT" && censusNow() + 1 > CENSUS_MAX) return { code: "CENSUS_MAX", reason_ar: CENSUS_TOO_HIGH };
          } else if (kind === "prealert_cancel") {
            const ex = signals.find((s) => s.id === r.signalId);
            if (!ex) return { code: "SIGNAL_UNKNOWN", reason_ar: SIGNAL_UNKNOWN };
            if (ex.arrived !== null) return { code: "SIGNAL_CLOSED", reason_ar: SIGNAL_CLOSED };
          }
          return null;
        }
        function onHl7(r) {
          const at = isoAmman(r.at);
          const kind = r.kind || (r.code === "AA" ? "prealert" : null);
          const refusal = r.code === "AA" && r.counted ? stateRefusal(kind, r) : null;
          const aa = r.code === "AA" && !refusal;
          const row = {
            control_id: r.controlId || null,
            type: r.type || null,
            kind: kind || null,
            triage: kind === "prealert" ? r.triage || null : null,
            ack: aa ? "AA" : "AR",
            counted: aa && !!r.counted,
            duplicate: !!r.duplicate,
            at,
            signal_id: kind === "prealert" || kind === "prealert_cancel" ? r.signalId || null : null,
            batch_id: kind === "orlist" ? r.listId || null : kind === "census" ? r.batchId || null : null,
            op_type: kind === "orlist" ? r.opType || null : null,
            census_event: kind === "census" ? r.event || null : null,
            index: r.index == null ? null : r.index,
            total: r.total == null ? null : r.total,
            reason_ar: refusal ? refusal.reason_ar : r.reason_ar || null
          };
          if (aa) row.raw = r.raw;
          else row.segments = refusal ? SEGMENTS_OF[kind].slice() : r.segments || null;
          hl7Recent.unshift(row);
          if (hl7Recent.length > 30) hl7Recent.length = 30;
          lastMessageAt = at;
          log.append("hl7", {
            control_id: row.control_id,
            type: row.type,
            kind: row.kind,
            triage: row.triage,
            ack: row.ack,
            counted: row.counted,
            duplicate: row.duplicate,
            reason_code: refusal ? refusal.code : r.reason_code || null
          });
          bump();
          if (refusal) {
            const e = new Error("refused by state");
            e.code = refusal.code;
            e.reason_ar = refusal.reason_ar;
            throw e;
          }
          if (!(aa && r.counted)) return;
          lastDataAt = at;
          if (kind === "prealert") countPrealert(r, at);
          else if (kind === "orlist") countOrOp(r, at);
          else if (kind === "census") countCensus(r, at);
          else if (kind === "prealert_cancel") countCancel(r, at);
        }
        function countPrealert(r, at) {
          let sig = signals.find((s) => s.id === r.signalId);
          if (!sig) {
            const old = signals.find((s) => s.replaced_by === r.signalId);
            sig = {
              id: r.signalId,
              received_at: at,
              counts: { red: 0, yellow: 0, green: 0 },
              total: r.total,
              cause: r.cause,
              eta_min: r.etaMin,
              acks_aa: 0,
              arrived: null,
              status: "active",
              ack_at: null,
              replaces: old ? old.id : null,
              replaced_by: null,
              cancelled_at: null
            };
            signals.push(sig);
          }
          sig.counts[r.triage]++;
          sig.acks_aa++;
          if (sig.acks_aa === sig.total) {
            sig.ack_at = isoAmman(/* @__PURE__ */ new Date());
            recompute("prealert");
          } else partial("prealert_partial");
        }
        function countCancel(r, at) {
          const sig = signals.find((s) => s.id === r.signalId);
          if (!sig) return;
          const update = r.cancelReason === "UPDATE";
          sig.status = update ? "replaced" : "cancelled";
          sig.cancelled_at = at;
          if (update) sig.replaced_by = r.replacedBy || null;
          if (update) partial("prealert_update");
          else recompute("prealert_cancel");
        }
        const isActive = (s) => !s.status || s.status === "active";
        function activeSignals() {
          return signals.filter(isActive);
        }
        function countOrOp(r, at) {
          let l = orLists.find((x) => x.id === r.listId);
          if (!l) {
            l = { id: r.listId, received_at: at, total: r.total, acks_aa: 0, cancelled: null, reconciled_at: null, corrections: [], ops: [] };
            orLists.push(l);
          }
          l.ops.push({ n: r.index, type: r.opType, start: r.start, duration_min: r.durationMin });
          l.ops.sort((a, b) => a.n - b.n);
          l.acks_aa++;
          if (l.acks_aa === l.total) recompute("orlist");
          else partial("orlist_partial");
        }
        function countCensus(r, at) {
          let b = censusUpdates.find((x) => x.id === r.batchId);
          if (!b) {
            b = { id: r.batchId, received_at: at, admitted: 0, discharged: 0, total: r.total, acks_aa: 0 };
            censusUpdates.push(b);
          }
          if (r.event === "ADMIT") {
            b.admitted++;
            census.admitted++;
          } else {
            b.discharged++;
            census.discharged++;
          }
          b.acks_aa++;
          if (b.acks_aa === b.total) recompute("census");
          else partial("census_partial");
        }
        function prevView(s) {
          return {
            p10: s.p10,
            p50: s.p50,
            p80: s.p80,
            p90: s.p90,
            nurses_needed: s.nurses_needed,
            gap: s.gap,
            p_short: s.p_short,
            p_short_plus1: s.p_short_plus1,
            short_count: s.short_count,
            roster: s.roster,
            hist: s.hist,
            staffed_beds: s.staffed_beds,
            p_enough: s.p_enough
          };
        }
        function tomorrowAfternoonKey() {
          const a = new Date(clock.getTime() + engine.TZ_OFFSET_MIN * 6e4);
          const t = new Date(Date.UTC(a.getUTCFullYear(), a.getUTCMonth(), a.getUTCDate() + 1));
          return pad(t.getUTCDate()) + "/" + pad(t.getUTCMonth() + 1) + " 15:00";
        }
        function orEffect(shifts) {
          if (!orLists.length) return null;
          const key = tomorrowAfternoonKey();
          const sh = shifts.find((s) => s.shift_key === key);
          if (!sh) return null;
          return {
            list_id: orLists[orLists.length - 1].id,
            shift_key: key,
            label_ar: sh.weekday_ar + " " + sh.date_dmy + " \xB7 " + sh.start,
            label_en: sh.weekday_en + " " + sh.date_dmy + " \xB7 " + sh.start,
            added_mean: sh.or_added
          };
        }
        function plannedExtraOf(key) {
          return requests.filter((q) => q.shift_key === key && OPEN_REQ.includes(q.status)).reduce((a, q) => a + q.extra, 0);
        }
        function plannedFields(r, i, roster) {
          const key = r.shifts[i].dmy + " " + r.shifts[i].start;
          const planned = plannedExtraOf(key);
          const rp = roster + planned;
          const staffed = Math.min(r.params.capacity, rp * r.params.ratio);
          return {
            confirmed_extra: extras[key] || 0,
            planned_extra: planned,
            roster_planned: rp,
            staffed_beds_planned: staffed,
            p_short_planned: engine.shortShare(r.totals[i], staffed)
          };
        }
        function refreshPlanned() {
          if (!forecast || !lastRun) return;
          forecast.shifts.forEach((s, i) => Object.assign(s, plannedFields(lastRun, i, s.roster)));
        }
        function buildPlanningPreview(r) {
          const sorted = r.totals.map((t) => Array.prototype.slice.call(t).sort((a, b) => a - b));
          const at = (level) => sorted.map((arr) => engine.nursesFor(r1(engine._rng.quantile(arr, level)), r.params));
          const cur = at(settings.level);
          return LEVELS.map((level) => {
            const nurses = at(level);
            return { level, label: "P" + Math.round(level * 100), nurses, changed: nurses.filter((n, i) => n !== cur[i]).length, current: level === settings.level };
          });
        }
        function buildForecast(r) {
          const tonight = engine.tonightIndex(r.shifts);
          const levelLabel = "P" + Math.round(r.level * 100);
          const shifts = r.shifts.map((s, i) => Object.assign({
            weekday_ar: s.weekday,
            weekday_en: text.weekdayEn(s.weekday),
            date_dmy: s.dmy,
            start: s.start,
            end: s.end,
            is_tonight: i === tonight,
            shift_key: s.dmy + " " + s.start,
            off_min: s.offMin,
            roster_extra: extras[s.dmy + " " + s.start] || 0,
            p10: s.p10,
            p50: s.p50,
            p80: s.plan,
            p90: s.p90,
            mean: s.mean,
            roster: s.roster,
            staffed_beds: s.staffedBeds,
            nurses_needed: s.nurses,
            gap: s.gap,
            over_capacity: s.overCapacity,
            or_added: typeof s.orAdded === "number" ? s.orAdded : 0,
            // Night build §4.2: the odds of a shortfall and the whole distribution, straight from the futures.
            p_short: s.pShort,
            p_short_plus1: s.pShortPlus1,
            p_no_free: s.pNoFree,
            p_over_cap: s.pOverCap,
            short_count: s.shortCount,
            hist: s.hist,
            p_enough: s.pEnough,
            p_enough_plus1: s.pEnoughPlus1,
            roster_plus1: s.roster + 1,
            staffed_beds_plus1: s.staffedBedsPlus1,
            status_ar: statusAr(s.gap),
            status_en: text.statusEn(s.gap),
            action_line_ar: "\u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629\u060C " + s.weekday + " " + s.dmy + " \u0645\u0646 " + s.start + " \u062D\u062A\u0649 " + s.end + ": \u0627\u0644\u062D\u0627\u062C\u0629 " + nursesAr(s.nurses) + " \u0628\u0645\u0633\u062A\u0648\u0649 " + levelLabel + "\u060C \u0648\u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 " + s.roster + ". " + statusAr(s.gap) + ".",
            action_line_en: "ICU, " + text.weekdayEn(s.weekday) + " " + s.dmy + " from " + s.start + " to " + s.end + ": " + text.nursesEn(s.nurses) + " needed at " + levelLabel + ", " + s.roster + " on the roster. " + text.statusEn(s.gap) + ".",
            // addendum 1: bed_odds[k] = share of the futures needing at least k beds (k = 1..20, [0] = null)
            bed_odds: s.bedOdds.slice(),
            // §7 item 9 (contract §3.6): the balances the pages print, and where the census comes from (same futures)
            nurse_balance: s.roster - s.nurses,
            bed_balance: s.staffedBeds - Math.ceil(s.plan - 1e-9),
            sources: {
              current: s.sources.current,
              routine: s.sources.routine,
              signals: s.sources.signals.map((x) => ({ id: x.id, mean: x.mean })),
              or_list: s.sources.orList,
              total: s.sources.total,
              staffed: s.sources.staffed
            }
          }, plannedFields(r, i, s.roster)));
          return {
            computed_at: isoAmman(/* @__PURE__ */ new Date()),
            ms: r.ms,
            futures: r.futures,
            level: r.level,
            seed: r.params.seed,
            level_label: levelLabel,
            shifts,
            paths: r.paths.map((p) => p.slice()),
            summary: { short: shifts.filter((x) => x.gap > 0).length, enough: shifts.filter((x) => x.gap <= 0).length },
            or_effect: orEffect(shifts)
          };
        }
        function engineParams(censusValue) {
          const p = { census: censusValue, level: settings.level };
          UNIT_KEYS.forEach((k) => {
            p[k] = settings[k];
          });
          return p;
        }
        function sigsForEngine(list) {
          return list.filter(isActive).map((s) => ({ id: s.id, counts: s.counts, total: s.total, etaMin: s.eta_min, atMin: 0, arrived: s.arrived }));
        }
        function moreFor(lists) {
          return lists.length ? { orLists: orListsForEngine(lists), orLedger: { a: orLedger.a, b: orLedger.b } } : void 0;
        }
        function run(params, sigs, ex, more, fresh) {
          const key = JSON.stringify([params, sigs, [ledger.a, ledger.b], ex || {}, more ? [more.orLists, more.orLedger] : null]);
          const hit = fresh ? null : runs.get(key);
          if (hit) {
            runs.delete(key);
            runs.set(key, hit);
            return hit;
          }
          runs.delete(key);
          const r = engine.forecast(params, sigs, ledger, clock, ex, more);
          runs.set(key, r);
          if (runs.size > 16) runs.delete(runs.keys().next().value);
          return r;
        }
        const point = (r, i, staffed) => ({ mean: r.shifts[i].mean, p80: r.shifts[i].plan, p_short: engine.shortShare(r.totals[i], staffed) });
        const delta = (a, b) => ({ mean: r1(a.mean - b.mean), p80: r1(a.p80 - b.p80), p_short: r1(a.p_short - b.p_short) });
        function buildContrib(main) {
          const S = main.shifts.length;
          const keys = main.shifts.map((s) => s.dmy + " " + s.start);
          const extraOf = (i) => extras[keys[i]] || 0;
          const staffedWith = (i, extra) => Math.min(main.params.capacity, (main.shifts[i].roster - extraOf(i) + extra) * main.params.ratio);
          const orig = keys.map((_, i) => staffedWith(i, 0));
          const base = run(engineParams(CENSUS_BASE), [], {}, void 0);
          const sigCensus = CENSUS_BASE + census.admitted - census.discharged;
          const withSignals = census.transferred_out ? run(engineParams(sigCensus), sigsForEngine(signals), {}, moreFor(orLists)) : main;
          const pts = (r, staffed) => keys.map((_, i) => point(r, i, staffed[i]));
          const B = pts(base, orig), W = pts(withSignals, orig);
          const items = [];
          const add = (id, kind, group, labels, d) => items.push({ id, kind, group, label_ar: labels[0], label_en: labels[1], d });
          activeSignals().forEach((s) => {
            const r = run(engineParams(sigCensus), sigsForEngine(signals.filter((x) => x !== s)), {}, moreFor(orLists));
            const without = pts(r, orig);
            const cause = message.CAUSES.find((c) => c.code === s.cause);
            add(s.id, "call", "signal", [
              "\u0646\u062F\u0627\u0621 " + (cause ? cause.label_ar : s.cause) + " " + s.id + " \xB7 " + s.total + " \u0645\u0635\u0627\u0628\u064A\u0646",
              "Call " + s.id + " \xB7 " + (text.CAUSE_EN[s.cause] || s.cause) + " \xB7 " + s.total + " injured"
            ], W.map((w, i) => delta(w, without[i])));
          });
          orLists.forEach((l) => {
            const r = run(engineParams(sigCensus), sigsForEngine(signals), {}, moreFor(orLists.filter((x) => x !== l)));
            const without = pts(r, orig);
            add(
              l.id,
              "orlist",
              "signal",
              ["\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A " + l.id + " \xB7 " + l.total + " \u0639\u0645\u0644\u064A\u0627\u062A", "OR list " + l.id + " \xB7 " + l.total + " operations"],
              W.map((w, i) => delta(w, without[i]))
            );
          });
          censusUpdates.forEach((b) => {
            const r = run(engineParams(sigCensus - b.admitted + b.discharged), sigsForEngine(signals), {}, moreFor(orLists));
            const without = pts(r, orig);
            add(
              b.id,
              "census",
              "signal",
              ["\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 " + b.id + " \xB7 \u062F\u062E\u0644 " + b.admitted + " \xB7 \u062E\u0631\u062C " + b.discharged, "Census " + b.id + " \xB7 " + b.admitted + " in \xB7 " + b.discharged + " out"],
              W.map((w, i) => delta(w, without[i]))
            );
          });
          const sum = (group) => keys.map((_, i) => items.filter((x) => x.group === group).reduce((acc, x) => ({
            mean: acc.mean + x.d[i].mean,
            p80: acc.p80 + x.d[i].p80,
            p_short: acc.p_short + x.d[i].p_short
          }), { mean: 0, p80: 0, p_short: 0 }));
          const sigSum = sum("signal");
          const interaction = W.map((w, i) => delta(delta(w, B[i]), sigSum[i]));
          const T = pts(main, orig);
          if (census.transferred_out) {
            const done = transfers.filter((t) => MOVED.includes(t.stage));
            add(done.map((t) => t.id).join("\xB7"), "transfers", "decision", [
              "\u0646\u0642\u0644 " + census.transferred_out + " \u0625\u0644\u0649 \u0645\u0633\u062A\u0634\u0641\u0649 \u0622\u062E\u0631",
              "Transfer of " + census.transferred_out + " to another hospital"
            ], T.map((t, i) => delta(t, W[i])));
          }
          const given = keys.map(() => 0);
          requests.filter((q) => DONE_REQ.includes(q.status)).slice().reverse().forEach((q) => {
            const i = keys.indexOf(q.shift_key);
            const d = keys.map(() => ({ mean: 0, p80: 0, p_short: 0 }));
            if (i >= 0) {
              const before = engine.shortShare(main.totals[i], staffedWith(i, given[i]));
              given[i] += q.extra;
              const after = engine.shortShare(main.totals[i], staffedWith(i, given[i]));
              d[i] = { mean: 0, p80: 0, p_short: r1(after - before) };
            }
            add(q.id, "nurse", "decision", ["\u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A " + q.id + " \xB7 " + q.shift_label_ar, "Extra nurse " + q.id + " \xB7 " + q.shift_label_en], d);
          });
          const total = main.shifts.map((s) => ({ mean: s.mean, p80: s.plan, p_short: s.pShort }));
          return {
            shift_keys: keys,
            base: B.map((x) => ({ mean: x.mean, p80: x.p80, p_short: x.p_short })),
            with_signals: W.map((x) => ({ mean: x.mean, p80: x.p80, p_short: x.p_short })),
            items,
            interaction,
            total
          };
        }
        function causeOf(reason) {
          const last = (list2) => list2.length ? list2[list2.length - 1] : null;
          const sig = last(activeSignals()), list = last(orLists), batch = last(censusUpdates);
          const causeName = (s) => {
            const c = message.CAUSES.find((x) => x.code === s.cause);
            return c ? c.label_ar : s.cause;
          };
          switch (reason) {
            case "prealert":
            case "prealert_partial":
            case "prealert_update":
              return sig ? ["\u0646\u062F\u0627\u0621 " + causeName(sig) + " " + sig.id + " \xB7 " + sig.total + " \u0645\u0635\u0627\u0628\u064A\u0646", "Call " + sig.id + " \xB7 " + (text.CAUSE_EN[sig.cause] || sig.cause) + " \xB7 " + sig.total + " injured", sig.id] : ["\u0646\u062F\u0627\u0621 \u0625\u0633\u0639\u0627\u0641", "An ambulance call", null];
            case "prealert_cancel":
              return ["\u0625\u0644\u063A\u0627\u0621 \u0646\u062F\u0627\u0621 \u0625\u0633\u0639\u0627\u0641", "An ambulance call was cancelled", null];
            case "orlist":
            case "orlist_partial":
              return list ? ["\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A " + list.id + " \xB7 " + list.total + " \u0639\u0645\u0644\u064A\u0627\u062A", "OR list " + list.id + " \xB7 " + list.total + " operations", list.id] : ["\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A", "The OR list", null];
            case "census":
            case "census_partial":
              return batch ? ["\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 " + batch.id + " \xB7 \u062F\u062E\u0644 " + batch.admitted + " \xB7 \u062E\u0631\u062C " + batch.discharged, "Census " + batch.id + " \xB7 " + batch.admitted + " in \xB7 " + batch.discharged + " out", batch.id] : ["\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644", "A census update", null];
            case "reconcile":
              return ["\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646 \u0645\u0646 \u0646\u062F\u0627\u0621", "Arrivals recorded for a call", null];
            case "or_reconcile":
            case "or_correct":
              return ["\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629", "Cancelled operations recorded", null];
            case "approve":
            case "assign":
            case "request_cancel":
              return ["\u062A\u063A\u0637\u064A\u0629 \u0645\u0645\u0631\u0636 \u0645\u062E\u0637\u0637\u0629", "Planned nurse cover", null];
            case "confirm":
              return ["\u062A\u0623\u0643\u064A\u062F \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A", "An extra nurse confirmed", null];
            case "transfer":
              return ["\u0646\u0642\u0644 \u0645\u0631\u064A\u0636 \u0625\u0644\u0649 \u0645\u0633\u062A\u0634\u0641\u0649 \u0622\u062E\u0631", "A patient moved to another hospital", null];
            case "transfer_stage":
              return ["\u0645\u0631\u062D\u0644\u0629 \u0646\u0642\u0644", "A transfer stage", null];
            case "settings":
              return ["\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A", "Settings changed", null];
            case "reconnect":
              return ["\u0639\u0648\u062F\u0629 \u062E\u0637 \u062D\u0643\u064A\u0645", "The Hakeem feed is back", null];
            default:
              return ["\u062A\u0648\u0642\u0639 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0639\u0631\u0636", "The opening forecast", null];
          }
        }
        function evaluateAlerts(reason) {
          if (!forecast) return;
          const now = isoAmman(/* @__PURE__ */ new Date());
          const cause = causeOf(reason);
          const newestSig = activeSignals().length ? activeSignals()[activeSignals().length - 1].id : null;
          const push = (a, p, status) => {
            a.history.push({ at: now, p, status });
            if (a.history.length > HISTORY_KEEP) a.history.splice(0, a.history.length - HISTORY_KEEP);
          };
          forecast.shifts.forEach((s) => {
            const p = s.p_short;
            const sev = p >= settings.urgent ? "critical" : p >= settings.warn ? "warning" : null;
            const open = alerts.find((a) => a.shift_key === s.shift_key && a.status !== "closed");
            if (!open) {
              if (!sev) return;
              const a = {
                id: "N" + String(++lastAlertNo).padStart(3, "0"),
                shift_key: s.shift_key,
                weekday_ar: s.weekday_ar,
                weekday_en: s.weekday_en,
                date_dmy: s.date_dmy,
                start: s.start,
                severity: sev,
                status: "new",
                p_at_trigger: p,
                p_now: p,
                p_prev: null,
                p_planned: s.p_short_planned,
                triggered_at: now,
                updated_at: now,
                closed_at: null,
                owner_role: "nursing",
                acked: null,
                cause_ar: cause[0],
                cause_en: cause[1],
                history: [],
                // the names the pages used before the fix plan, kept while they move over
                shift_label_ar: s.weekday_ar + " " + s.date_dmy + " \xB7 " + s.start,
                shift_label_en: s.weekday_en + " " + s.date_dmy + " \xB7 " + s.start,
                level: sev === "critical" ? "urgent" : "warn",
                p_short: p,
                threshold: sev === "critical" ? settings.urgent : settings.warn,
                to: "nursing",
                at: now,
                at_clock: CLOCK_ISO.slice(11, 16),
                cause: newestSig,
                acked_at: null,
                acked_by: null
              };
              push(a, p, "new");
              alerts.unshift(a);
              log.append("alert", { alert_id: a.id, shift_key: a.shift_key, level: a.level, p_short: p, threshold: a.threshold, cause: a.cause, reason });
              return;
            }
            const prev = open.p_now;
            open.p_planned = s.p_short_planned;
            if (!sev) {
              Object.assign(open, { status: "closed", p_prev: prev, p_now: p, p_short: p, updated_at: now, closed_at: now });
              push(open, p, "closed");
              log.append("alert_close", { alert_id: open.id, shift_key: open.shift_key, p_short: p, reason });
              return;
            }
            const moved = p !== prev;
            const status = p > prev ? "rising" : p < prev ? "falling" : "ongoing";
            if (sev !== open.severity) {
              if (sev === "critical") {
                open.acked = null;
                open.acked_at = null;
                open.acked_by = null;
                log.append("alert", { alert_id: open.id, shift_key: open.shift_key, level: "urgent", p_short: p, threshold: settings.urgent, cause: newestSig, reason });
              }
              open.severity = sev;
              open.level = sev === "critical" ? "urgent" : "warn";
              open.threshold = sev === "critical" ? settings.urgent : settings.warn;
            }
            if (moved || open.status !== status) open.updated_at = now;
            Object.assign(open, { status, p_prev: moved ? prev : open.p_prev, p_now: p, p_short: p });
            if (moved) push(open, p, status);
          });
        }
        function alertPolicy() {
          return {
            warn: settings.warn,
            urgent: settings.urgent,
            scope_h: 72,
            text_ar: "\u062A\u0646\u0628\u064A\u0647 \u0639\u0646\u062F\u0645\u0627 \u064A\u0628\u0644\u063A \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 " + settings.warn + "% \u0641\u064A \u0623\u064A \u0645\u0646\u0627\u0648\u0628\u0629 \u062E\u0644\u0627\u0644 72 \u0633\u0627\u0639\u0629\u060C \u0648\u062D\u0631\u062C \u0645\u0646 " + settings.urgent + "%. \u064A\u064F\u0639\u0627\u062F \u0627\u0644\u062A\u0642\u064A\u064A\u0645 \u0628\u0639\u062F \u0643\u0644 \u0625\u062F\u062E\u0627\u0644\u060C \u0648\u064A\u064F\u063A\u0644\u0642 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0625\u0630\u0627 \u0646\u0632\u0644 \u0627\u0644\u0627\u062D\u062A\u0645\u0627\u0644 \u0639\u0646 " + settings.warn + "%.",
            text_en: "An alert when the odds of a shortfall reach " + settings.warn + "% on any shift in the next 72 hours, critical from " + settings.urgent + "%. Re-evaluated after every input; an alert closes when the odds fall below " + settings.warn + "%."
          };
        }
        function alertView(a) {
          return Object.assign({}, a, { acked: a.acked ? Object.assign({}, a.acked) : null, history: a.history.map((h) => Object.assign({}, h)) });
        }
        function ackAlert(alertId, role) {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
          const a = alerts.find((x) => x.id === alertId);
          if (!a) throw { status: 404, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u062A\u0646\u0628\u064A\u0647 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", reason_en: "There is no alert with this number." };
          if (a.acked) throw { status: 409, reason_ar: "\u0623\u064F\u0643\u0651\u062F \u0647\u0630\u0627 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u0645\u0646 \u0642\u0628\u0644.", reason_en: "This alert was already acknowledged." };
          const at = isoAmman(/* @__PURE__ */ new Date());
          a.acked = { role: role || null, at };
          a.acked_at = at;
          a.acked_by = role || null;
          log.append("alert_ack", { alert_id: a.id, role: a.acked_by });
          bump();
          return alertView(a);
        }
        function whatif(body) {
          if (!feedConnected || !forecast) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
          const bad = (ar, en) => {
            throw { status: 400, reason_ar: ar, reason_en: en };
          };
          const call = body.add_call === null || body.add_call === void 0 ? null : CALLS.find((c) => c.n === body.add_call);
          if (body.add_call !== null && body.add_call !== void 0 && !call) bad("\u0627\u0644\u0646\u062F\u0627\u0621 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u0646 1 \u0625\u0644\u0649 4.", "The call must be 1 to 4.");
          const cd = body.census_delta === void 0 || body.census_delta === null ? 0 : body.census_delta;
          if (!Number.isInteger(cd) || cd < -2 || cd > 2) bad("\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u0646 \u22122 \u0625\u0644\u0649 +2.", "The census change must be \u22122 to +2.");
          const now = censusNow();
          if (now + cd < 0 || now + cd > CENSUS_MAX) bad(CENSUS_NEGATIVE, "The census cannot go below 0.");
          let nurse = null;
          if (body.nurse !== null && body.nurse !== void 0) {
            const n = body.nurse;
            if (!n || typeof n !== "object" || Object.keys(n).some((k) => k !== "shift_key" && k !== "delta")) bad("\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641.", "The request has an unknown field.");
            if (n.delta !== -1 && n.delta !== 1) bad("\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u22121 \u0623\u0648 +1.", "The nurse change must be \u22121 or +1.");
            if (!forecast.shifts.some((s) => s.shift_key === n.shift_key)) bad("\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0646\u0627\u0648\u0628\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0648\u0642\u062A.", "There is no shift at this time.");
            nurse = { shift_key: n.shift_key, delta: n.delta };
          }
          const sigs = sigsForEngine(signals);
          if (call) sigs.push({ counts: { red: call.red, yellow: call.yellow, green: call.green }, total: call.red + call.yellow + call.green, etaMin: call.eta_min, atMin: 0, arrived: null });
          const r = run(engineParams(now + cd), sigs, extras, moreFor(orLists));
          const scenario = r.shifts.map((s, i) => {
            const key = s.dmy + " " + s.start;
            const roster = s.roster + (nurse && nurse.shift_key === key ? nurse.delta : 0);
            const staffed = Math.min(r.params.capacity, Math.max(0, roster) * r.params.ratio);
            return { shift_key: key, p_short: engine.shortShare(r.totals[i], staffed), p80: s.plan, nurses_needed: s.nurses, roster, gap: s.nurses - roster };
          });
          const current = forecast.shifts.map((s) => ({ shift_key: s.shift_key, p_short: s.p_short, p80: s.p80, nurses_needed: s.nurses_needed, roster: s.roster, gap: s.gap }));
          log.append("whatif", { add_call: call ? call.n : null, nurse_shift: nurse ? nurse.shift_key : null, nurse_delta: nurse ? nurse.delta : null, census_delta: cd });
          return {
            scenario: scenario.map((x, i) => Object.assign(x, { d_p_short: r1(x.p_short - current[i].p_short), d_need: x.nurses_needed - current[i].nurses_needed })),
            current,
            applied: { add_call: call ? call.n : null, nurse, census_delta: cd }
          };
        }
        function setPlanning(body) {
          const bad = (ar, en) => {
            throw { status: 400, reason_ar: ar, reason_en: en };
          };
          const next = Object.assign({}, settings);
          if (body.restore) {
            next.level = DEFAULT_SETTINGS.level;
            next.warn = DEFAULT_SETTINGS.warn;
            next.urgent = DEFAULT_SETTINGS.urgent;
          } else {
            if (body.level !== void 0) {
              if (LEVELS.indexOf(body.level) < 0) bad("\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 P75 \u0623\u0648 P80 \u0623\u0648 P90.", "The planning level must be P75, P80 or P90.");
              next.level = body.level;
            }
            for (const k of ["warn", "urgent"]) if (body[k] !== void 0) {
              if (!Number.isInteger(body[k]) || body[k] < 5 || body[k] > 95) bad("\u0627\u0644\u0639\u062A\u0628\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 5 \u0625\u0644\u0649 95.", "A threshold must be a whole number from 5 to 95.");
              next[k] = body[k];
            }
            if (next.warn >= next.urgent) bad("\u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0623\u0642\u0644 \u0645\u0646 \u0627\u0644\u0639\u062A\u0628\u0629 \u0627\u0644\u0639\u0627\u062C\u0644\u0629.", "The warning threshold must be below the urgent one.");
          }
          settings = next;
          log.append("settings", { what: "planning", level: next.level, warn: next.warn, urgent: next.urgent });
          recompute("settings");
          return settingsView();
        }
        function unitsNext(body) {
          const bad = (ar, en) => {
            throw { status: 400, reason_ar: ar, reason_en: en };
          };
          const next = Object.assign({}, settings);
          if (body.restore) UNIT_KEYS.forEach((k) => {
            next[k] = DEFAULT_SETTINGS[k];
          });
          else {
            for (const k of UNIT_KEYS) {
              if (body[k] === void 0) continue;
              const m = engine.META.find((x) => x.key === k);
              if (!Number.isInteger(body[k]) || body[k] < Math.max(1, m.min) || body[k] > Math.min(60, m.max)) bad("\u0642\u064A\u0645\u0629 \u063A\u064A\u0631 \u0645\u0642\u0628\u0648\u0644\u0629: " + k + ".", "Value not accepted: " + k + ".");
              next[k] = body[k];
            }
            if (censusNow() > next.capacity) bad("\u0627\u0644\u0633\u0639\u0629 \u0623\u0642\u0644 \u0645\u0646 \u0639\u062F\u062F \u0627\u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0622\u0646.", "The capacity is below the patients now.");
          }
          return next;
        }
        function previewUnits(body) {
          if (!feedConnected || !forecast) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
          const next = unitsNext(body);
          const p = { census: censusNow(), level: next.level };
          UNIT_KEYS.forEach((k) => {
            p[k] = next[k];
          });
          const r = run(p, sigsForEngine(signals), extras, moreFor(orLists));
          const shifts = r.shifts.map((s, i) => {
            const cur = forecast.shifts[i];
            const row = {
              shift_key: cur.shift_key,
              weekday_ar: cur.weekday_ar,
              weekday_en: cur.weekday_en,
              date_dmy: cur.date_dmy,
              start: cur.start,
              end: cur.end,
              roster_now: cur.roster,
              roster_new: s.roster,
              staffed_beds_now: cur.staffed_beds,
              staffed_beds_new: s.staffedBeds,
              nurses_needed_now: cur.nurses_needed,
              nurses_needed_new: s.nurses,
              gap_now: cur.gap,
              gap_new: s.gap,
              p_short_now: cur.p_short,
              p_short_new: s.pShort
            };
            row.changed = row.roster_new !== row.roster_now || row.gap_new !== row.gap_now || row.p_short_new !== row.p_short_now || row.staffed_beds_new !== row.staffed_beds_now;
            return row;
          });
          const unit = {};
          UNIT_KEYS.forEach((k) => {
            unit[k] = next[k];
          });
          return { applied: false, settings: unit, shifts, changed: shifts.filter((x) => x.changed).length };
        }
        function setUnits(body) {
          const next = unitsNext(body);
          settings = next;
          log.append("settings", { what: "units", capacity: next.capacity, ratio: next.ratio, roster: [next.rosterDay, next.rosterEve, next.rosterNight] });
          recompute("settings");
          return settingsView();
        }
        function settingsView() {
          const v = Object.assign({}, settings);
          v.level_label = "P" + Math.round(settings.level * 100);
          v.levels = LEVELS.map((l) => ({ value: l, label: "P" + Math.round(l * 100) }));
          v.defaults = Object.assign({}, DEFAULT_SETTINGS);
          v.is_default = Object.keys(DEFAULT_SETTINGS).every((k) => settings[k] === DEFAULT_SETTINGS[k]);
          return v;
        }
        function orListsForEngine(lists) {
          return (lists || orLists).map((l) => ({
            total: l.total,
            cancelled: l.cancelled,
            ops: l.ops.map((op) => ({
              n: op.n,
              q: OR_Q[op.type],
              endMin: (message.parseWall(op.start).getTime() - clock.getTime()) / 6e4 + op.duration_min
            }))
          }));
        }
        function inputsKey() {
          return JSON.stringify([
            signals.map((s) => [s.id, s.acks_aa, s.arrived, s.status]),
            [census.admitted, census.discharged, census.transferred_out],
            orLists.map((l) => [l.id, l.acks_aa, l.cancelled]),
            transfers.filter((t) => t.status === "approved").map((t) => [t.id, t.stage]),
            extras
          ]);
        }
        const inFlight = () => transfers.some((t) => t.status === "approved" && IN_FLIGHT.includes(t.stage));
        const plannedOut = () => transfers.filter((t) => t.status === "approved" && IN_FLIGHT.includes(t.stage)).reduce((a, t) => a + t.count, 0);
        function buildNetwork(r, now) {
          const v = network.compute({ main: r, censusNow: now, clock, censusIn, futures: engine.M6.networkFutures });
          if (suppressedKey !== null && suppressedKey !== inputsKey()) suppressedKey = null;
          const raw = suppressedKey === null && !inFlight() ? network.suggest(v.hospitals) : null;
          if (!raw) suggestion = null;
          else if (suggestion && suggestion.to === raw.to) suggestion = Object.assign({ id: suggestion.id, proposed_at: suggestion.proposed_at }, raw);
          else suggestion = Object.assign({ id: "T" + String(++lastTransferNo).padStart(3, "0"), proposed_at: isoAmman(/* @__PURE__ */ new Date()) }, raw);
          v.suggestion = suggestion ? Object.assign({}, suggestion) : null;
          return v;
        }
        const CHANGE_OF = {
          prealert: "call",
          orlist: "orlist",
          census: "census",
          approve: "nurse",
          transfer: "transfer",
          settings: "settings",
          reconcile: "arrivals",
          or_reconcile: "cancellations",
          confirm: "nurse",
          prealert_cancel: "call",
          prealert_update: "call",
          or_correct: "cancellations"
        };
        function buildDecisions(r, now) {
          const i = engine.tonightIndex(r.shifts), sh = r.shifts[i];
          let move = null;
          if (now - 1 >= 0) {
            const w = run(engineParams(now - 1), sigsForEngine(signals), extras, moreFor(orLists));
            move = engine.shortShare(w.totals[i], sh.staffedBeds);
          }
          return {
            shift_key: sh.dmy + " " + sh.start,
            p_short: sh.pShort,
            p10: sh.p10,
            p90: sh.p90,
            roster: sh.roster,
            need: sh.nurses,
            gap: sh.gap,
            census_now: now,
            signals: activeSignals().map((s) => s.id),
            recommended: sh.gap > 0 ? "nurse" : "none",
            options: [{ id: "none", p_short: sh.pShort }, { id: "nurse", p_short: sh.pShortPlus1 }, { id: "move", p_short: move }]
          };
        }
        function recompute(reason) {
          cancelTimer();
          if (!feedConnected) {
            forecast = null;
            net = null;
            contrib = null;
            return;
          }
          if (forecast) {
            previous = forecast.shifts.map(prevView);
            previousPaths = forecast.paths;
          }
          const now = censusNow();
          const r = run(engineParams(now), sigsForEngine(signals), extras, moreFor(orLists), true);
          lastRun = r;
          forecast = buildForecast(r);
          engineRunAt = forecast.computed_at;
          forecast.change = CHANGE_OF[reason] && previous ? { kind: CHANGE_OF[reason], reason } : null;
          contrib = buildContrib(r);
          decisions = buildDecisions(r, now);
          net = buildNetwork(r, now);
          planningPreview = buildPlanningPreview(r);
          evaluateAlerts(reason);
          const t = forecast.shifts.find((s) => s.is_tonight);
          log.append("forecast", {
            reason,
            tonight: t ? { p80: t.p80, nurses_needed: t.nurses_needed, roster: t.roster, gap: t.gap, p_short: t.p_short } : null,
            census_now: now,
            ms: forecast.ms
          });
          bump();
        }
        function reconcile(signalId, arrived) {
          const sig = signals.find((s) => s.id === signalId);
          if (!sig) throw { status: 404, reason_ar: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0625\u0634\u0627\u0631\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645." };
          if (sig.arrived !== null) throw { status: 409, reason_ar: "\u0633\u064F\u062C\u0651\u0644 \u0648\u0635\u0648\u0644 \u0647\u0630\u0647 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0645\u0646 \u0642\u0628\u0644." };
          if (!isActive(sig)) throw { status: 409, reason_ar: "\u0623\u064F\u0644\u063A\u064A\u062A \u0647\u0630\u0647 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0623\u0648 \u0627\u0633\u062A\u064F\u0628\u062F\u0644\u062A\u060C \u0641\u0644\u0627 \u064A\u064F\u0633\u062C\u064E\u0651\u0644 \u0644\u0647\u0627 \u0648\u0635\u0648\u0644.", reason_en: "This signal was cancelled or replaced, so no arrivals are recorded for it." };
          if (!Number.isInteger(arrived) || arrived < 0 || arrived > sig.total) {
            throw { status: 400, reason_ar: "\u0639\u062F\u062F \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 0 \u0625\u0644\u0649 " + sig.total + "." };
          }
          ledger = engine.ledgerUpdate(ledger, arrived, sig.total);
          saveLedger();
          sig.arrived = arrived;
          log.append("reconcile", { signal_id: sig.id, arrived, total: sig.total, ledger: { a: ledger.a, b: ledger.b } });
          recompute("reconcile");
          return ledgerView();
        }
        function reconcileOrList(listId, cancelled) {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON };
          const l = orLists.find((x) => x.id === listId);
          if (!l) throw { status: 404, reason_ar: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645." };
          if (l.cancelled !== null) throw { status: 409, reason_ar: "\u0633\u064F\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 \u0647\u0630\u0647 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0645\u0646 \u0642\u0628\u0644." };
          if (!Number.isInteger(cancelled) || cancelled < 0 || cancelled > l.total) {
            throw { status: 400, reason_ar: "\u0639\u062F\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 0 \u0625\u0644\u0649 " + l.total + "." };
          }
          orLedger = engine.orLedgerUpdate(orLedger, cancelled, l.total);
          saveOrLedger();
          l.cancelled = cancelled;
          l.reconciled_at = isoAmman(/* @__PURE__ */ new Date());
          log.append("or_reconcile", { list_id: l.id, cancelled, total: l.total, or_ledger: { a: orLedger.a, b: orLedger.b } });
          recompute("or_reconcile");
          return orLedgerView();
        }
        function correctOrList(listId, cancelled, reason, role) {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
          const l = orLists.find((x) => x.id === listId);
          if (!l) throw { status: 404, reason_ar: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", reason_en: "There is no OR list with this number." };
          if (!OR_CORRECTION_REASONS.includes(reason)) throw { status: 400, reason_ar: "\u0633\u0628\u0628 \u0627\u0644\u062A\u0635\u062D\u064A\u062D \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646: \u062E\u0637\u0623 \u0625\u062F\u062E\u0627\u0644 \u0623\u0648 \u062A\u062D\u062F\u064A\u062B \u0645\u0646 \u063A\u0631\u0641\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0623\u0648 \u0625\u0644\u063A\u0627\u0621 \u0645\u062A\u0623\u062E\u0631.", reason_en: "The reason must be entry_error, or_update or late_cancel." };
          if (!Number.isInteger(cancelled) || cancelled < 0 || cancelled > l.total) {
            throw { status: 400, reason_ar: "\u0639\u062F\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 0 \u0625\u0644\u0649 " + l.total + ".", reason_en: "The cancelled count must be a whole number from 0 to " + l.total + "." };
          }
          if (l.cancelled === null) throw { status: 409, reason_ar: "\u0644\u0645 \u064A\u064F\u0633\u062C\u064E\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 \u0647\u0630\u0647 \u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0628\u0639\u062F\u060C \u0641\u0644\u0627 \u0634\u064A\u0621 \u064A\u064F\u0635\u062D\u064E\u0651\u062D.", reason_en: "No count was recorded for this list yet, so there is nothing to correct." };
          if (l.cancelled === cancelled) throw { status: 409, reason_ar: "\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0645\u0633\u062C\u0651\u0644 \u0647\u0648 \u0646\u0641\u0633\u0647.", reason_en: "That is already the recorded count." };
          const from = l.cancelled;
          orLedger = engine.orLedgerCorrect(orLedger, from, cancelled);
          saveOrLedger();
          l.cancelled = cancelled;
          const c = { at: isoAmman(/* @__PURE__ */ new Date()), from, to: cancelled, reason, role: role || null };
          l.corrections.push(c);
          log.append("or_correct", { list_id: l.id, from, to: cancelled, reason, total: l.total, or_ledger: { a: orLedger.a, b: orLedger.b } });
          recompute("or_correct");
          return { or_ledger: orLedgerView(), correction: Object.assign({}, c) };
        }
        function checkCensus(admit, discharge) {
          const now = censusNow();
          if (discharge > now + admit) throw { status: 400, reason_ar: CENSUS_NEGATIVE };
          if (now + admit > CENSUS_MAX) throw { status: 400, reason_ar: CENSUS_TOO_HIGH };
        }
        function censusBatch(id) {
          const b = censusUpdates.find((x) => x.id === id);
          return b ? Object.assign({}, b) : null;
        }
        function decideTransfer(transferId, decision, role) {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON };
          if (!suggestion || suggestion.id !== transferId) throw { status: 404, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645." };
          if (decision !== "approve" && decision !== "decline") throw { status: 400, reason_ar: "\u0627\u0644\u0642\u0631\u0627\u0631 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629 \u0623\u0648 \u0631\u0641\u0636\u064B\u0627." };
          const s = suggestion;
          if (decision === "approve" && censusNow() - plannedOut() < s.count) throw { status: 409, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0645\u0631\u064A\u0636 \u0644\u0646\u0642\u0644\u0647." };
          const at = isoAmman(/* @__PURE__ */ new Date());
          const approve = decision === "approve";
          const rec = {
            id: s.id,
            from: s.from,
            to: s.to,
            to_name_ar: s.to_name_ar,
            to_name_en: s.to_name_en,
            count: s.count,
            travel_min: s.travel_min,
            reason_ar: s.reason_ar,
            reason_en: s.reason_en,
            horizon: s.horizon,
            status: approve ? "approved" : "declined",
            decided_at: at,
            stage: approve ? "awaiting_receiver" : "cancelled",
            history: [{ stage: "proposed", at: s.proposed_at || at, role: null }, { stage: approve ? "awaiting_receiver" : "cancelled", at, role: role || "beds" }]
          };
          transfers.unshift(rec);
          suggestion = null;
          log.append("transfer", { transfer_id: s.id, to: s.to, count: s.count, decision, stage: rec.stage });
          if (!approve) suppressedKey = inputsKey();
          if (net) net = Object.assign({}, net, { suggestion: null });
          evaluateAlerts("transfer_stage");
          bump();
          return transferView(rec);
        }
        function transferView(t) {
          return Object.assign({}, t, {
            stage_ar: STAGE_LABEL[t.stage][0],
            stage_en: STAGE_LABEL[t.stage][1],
            next: t.status === "approved" ? STAGE_NEXT[t.stage].slice() : [],
            planned: t.status === "approved" && IN_FLIGHT.includes(t.stage),
            history: t.history.map((h) => Object.assign({}, h))
          });
        }
        function advanceTransfer(transferId, to, role) {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
          const t = transfers.find((x) => x.id === transferId);
          if (!t) throw { status: 404, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u0642\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", reason_en: "There is no transfer with this number." };
          if (typeof to !== "string" || !STAGES.includes(to)) throw { status: 400, reason_ar: "\u0627\u0644\u0645\u0631\u062D\u0644\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629.", reason_en: "Unknown stage." };
          if (t.status !== "approved" || !STAGE_NEXT[t.stage].includes(to)) {
            throw { status: 409, reason_ar: "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0627\u0644\u0627\u0646\u062A\u0642\u0627\u0644 \u0625\u0644\u0649 \u0647\u0630\u0647 \u0627\u0644\u0645\u0631\u062D\u0644\u0629 \u0627\u0644\u0622\u0646: \u0627\u0644\u0646\u0642\u0644 \u0641\u064A \u0645\u0631\u062D\u0644\u0629 \xAB" + STAGE_LABEL[t.stage][0] + "\xBB.", reason_en: "This stage is not next: the transfer is at \xAB" + STAGE_LABEL[t.stage][1] + "\xBB." };
          }
          if (to === "departed" && censusNow() < t.count) throw { status: 409, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0645\u0631\u064A\u0636 \u0644\u0646\u0642\u0644\u0647.", reason_en: "There is no patient in this ICU to move." };
          const at = isoAmman(/* @__PURE__ */ new Date());
          t.stage = to;
          t.history.push({ stage: to, at, role: role || "beds" });
          if (to === "cancelled") t.status = "cancelled";
          log.append("transfer_stage", { transfer_id: t.id, to: t.to, count: t.count, stage: to });
          if (to === "departed") {
            census.transferred_out += t.count;
            censusIn[t.to] = (censusIn[t.to] || 0) + t.count;
            recompute("transfer");
          } else {
            if (to === "cancelled" && lastRun && forecast) net = buildNetwork(lastRun, censusNow());
            evaluateAlerts("transfer_stage");
            bump();
          }
          return transferView(t);
        }
        function setFeed(connected) {
          connected = !!connected;
          if (connected === feedConnected) return;
          feedConnected = connected;
          feedChangedAt = isoAmman(/* @__PURE__ */ new Date());
          log.append("feed", { connected });
          if (!connected) {
            cancelTimer();
            forecast = null;
            net = null;
            contrib = null;
            decisions = null;
            bump();
          } else recompute("reconnect");
        }
        function reset() {
          cancelTimer();
          signals = [];
          hl7Recent = [];
          ledger = engine.ledgerInit({});
          saveLedger();
          requests = [];
          extras = {};
          census = { admitted: 0, discharged: 0, transferred_out: 0 };
          censusUpdates = [];
          orLists = [];
          orLedger = engine.orLedgerInit();
          saveOrLedger();
          transfers = [];
          suggestion = null;
          suppressedKey = null;
          censusIn = {};
          net = null;
          previous = null;
          previousPaths = null;
          decisions = null;
          forecast = null;
          contrib = null;
          alerts = [];
          lastRun = null;
          planningPreview = null;
          lastDataAt = null;
          engineRunAt = null;
          settings = Object.assign({}, DEFAULT_SETTINGS);
          clock = CLOCK;
          if (!feedConnected) {
            feedConnected = true;
            feedChangedAt = isoAmman(/* @__PURE__ */ new Date());
            log.append("feed", { connected: true });
          }
          log.append("reset", {});
          bump();
        }
        const QUALS = NURSE_POOL.quals, POOLS = NURSE_POOL.pools;
        function nurseView(n) {
          return { id: n.id, qual: n.qual, qual_ar: QUALS[n.qual].label_ar, qual_en: QUALS[n.qual].label_en, pool_ar: POOLS[n.pool].label_ar, pool_en: POOLS[n.pool].label_en };
        }
        const nurseShifts = (id) => requests.filter((q) => HELD_REQ.includes(q.status) && q.nurses.includes(id)).map((q) => q.shift_key);
        function nursePoolView() {
          return NURSE_POOL.nurses.map((n) => Object.assign(nurseView(n), { eligible: !!QUALS[n.qual].eligible, assigned: nurseShifts(n.id) }));
        }
        function requestView(q) {
          const nurses = q.nurses.map((id) => nurseView(NURSE_POOL.nurses.find((n) => n.id === id)));
          return Object.assign({}, q, { nurses, nurse: nurses.length ? nurses[0] : null, history: q.history.map((h) => Object.assign({}, h)) });
        }
        function step(q, status, role, note) {
          const n = note || REQ_NOTE[status];
          q.status = status;
          q.history.push({ status, at: isoAmman(/* @__PURE__ */ new Date()), role: role || null, note_ar: n[0], note_en: n[1] });
        }
        const NO_REQUEST = { status: 404, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0637\u0644\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", reason_en: "There is no request with this number." };
        function findRequest(requestId) {
          const q = requests.find((r) => r.id === requestId);
          if (!q) throw NO_REQUEST;
          return q;
        }
        function feedOk() {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_EN_SHORT };
        }
        function createRequest(shiftKey, extra, role) {
          if (!feedConnected || !forecast) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_EN_SHORT };
          const sh = forecast.shifts.find((x) => x.shift_key === shiftKey);
          if (!sh) throw { status: 404, reason_ar: "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0646\u0627\u0648\u0628\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0648\u0642\u062A.", reason_en: "There is no shift at this time." };
          if (!Number.isInteger(extra) || extra < 1 || extra > 5) throw { status: 400, reason_ar: "\u0639\u062F\u062F \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 \u0627\u0644\u0625\u0636\u0627\u0641\u064A\u064A\u0646 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 1 \u0625\u0644\u0649 5.", reason_en: "The extra nurses must be a whole number from 1 to 5." };
          if (requests.some((r) => r.shift_key === shiftKey && r.status === "pending")) throw { status: 409, reason_ar: "\u064A\u0648\u062C\u062F \u0637\u0644\u0628 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0642\u0631\u0627\u0631 \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629.", reason_en: "A request for this shift is already waiting for a decision." };
          const now = /* @__PURE__ */ new Date();
          const sigs = activeSignals();
          const signalId = sigs.length ? sigs[sigs.length - 1].id : null;
          const req = {
            id: "R" + String(++lastRequestNo).padStart(3, "0"),
            shift_key: shiftKey,
            shift_label_ar: sh.weekday_ar + " " + sh.date_dmy + " \xB7 \u0645\u0646 " + sh.start + " \u062D\u062A\u0649 " + sh.end,
            shift_label_en: sh.weekday_en + " " + sh.date_dmy + " \xB7 " + sh.start + " to " + sh.end,
            unit_ar: "\u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629",
            unit_en: "ICU",
            requester_role: "icu",
            owner_role: "nursing",
            extra,
            needed: sh.nurses_needed,
            roster: sh.roster,
            p_short: sh.p_short,
            p_short_plus1: sh.p_short_plus1,
            reason_ar: "\u0627\u0644\u062D\u0627\u062C\u0629 " + nursesAr(sh.nurses_needed) + " \u0648\u0627\u0644\u062C\u062F\u0648\u0644 " + sh.roster + "\u060C \u0648\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 " + sh.p_short + "%" + (signalId ? "\u060C \u0628\u0639\u062F \u0627\u0644\u0646\u062F\u0627\u0621 " + signalId : "") + ".",
            reason_en: text.nursesEn(sh.nurses_needed) + " needed and " + sh.roster + " on the roster; odds of a shortfall " + sh.p_short + "%" + (signalId ? ", after call " + signalId : "") + ".",
            signal_id: signalId,
            status: "pending",
            created_at: isoAmman(now),
            decided_at: null,
            history: [],
            nurses: []
          };
          step(req, "pending", role || "icu", extra > 1 ? ["\u0637\u0644\u0628 " + nursesAr(extra) + " \u0625\u0636\u0627\u0641\u064A\u064A\u0646", extra + " extra nurses requested"] : null);
          requests.unshift(req);
          log.append("request", { request_id: req.id, shift_key: shiftKey, extra, needed: req.needed, roster: req.roster, signal_id: req.signal_id });
          bump();
          return requestView(req);
        }
        function decideRequest(requestId, decision, role) {
          const req = findRequest(requestId);
          if (req.status !== "pending") throw { status: 409, reason_ar: "\u0627\u062A\u064F\u0651\u062E\u0630 \u0627\u0644\u0642\u0631\u0627\u0631 \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0637\u0644\u0628 \u0645\u0646 \u0642\u0628\u0644.", reason_en: "This request was already decided." };
          if (decision !== "approve" && decision !== "decline") throw { status: 400, reason_ar: "\u0627\u0644\u0642\u0631\u0627\u0631 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629 \u0623\u0648 \u0631\u0641\u0636\u064B\u0627.", reason_en: "The decision must be approve or decline." };
          feedOk();
          step(req, decision === "approve" ? "approved" : "declined", role || "nursing");
          req.decided_at = isoAmman(/* @__PURE__ */ new Date());
          log.append("decision", { request_id: req.id, decision, shift_key: req.shift_key, extra: req.extra });
          if (decision === "approve") {
            refreshPlanned();
            evaluateAlerts("approve");
          }
          bump();
          return requestView(req);
        }
        function assignRequest(requestId, nurseId, role) {
          const req = findRequest(requestId);
          feedOk();
          const n = NURSE_POOL.nurses.find((x) => x.id === nurseId);
          if (!n) throw { status: 404, reason_ar: "\u0644\u0627 \u064A\u0648\u062C\u062F \u0645\u0645\u0631\u0636 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645 \u0641\u064A \u0627\u0644\u0645\u062C\u0645\u0639.", reason_en: "There is no nurse with this number in the pool." };
          if (req.status !== "approved") throw { status: 409, reason_ar: "\u0644\u0627 \u064A\u064F\u062E\u0635\u064E\u0651\u0635 \u0645\u0645\u0631\u0636 \u0625\u0644\u0627 \u0644\u0637\u0644\u0628 \u0645\u0648\u0627\u0641\u0642 \u0639\u0644\u064A\u0647 \u064A\u0646\u062A\u0638\u0631 \u0627\u0644\u062A\u062E\u0635\u064A\u0635.", reason_en: "A nurse can be assigned only to an approved request that is waiting for one." };
          if (!QUALS[n.qual].eligible) throw { status: 400, reason_ar: "\u0647\u0630\u0627 \u0627\u0644\u0645\u0645\u0631\u0636 \u063A\u064A\u0631 \u0645\u0624\u0647\u0644 \u0644\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u062D\u062B\u064A\u062B\u0629.", reason_en: "This nurse is not qualified for the ICU." };
          if (nurseShifts(n.id).includes(req.shift_key)) throw { status: 409, reason_ar: "\u0647\u0630\u0627 \u0627\u0644\u0645\u0645\u0631\u0636 \u0645\u0643\u0644\u0651\u0641 \u0628\u0645\u0646\u0627\u0648\u0628\u0629 \u0641\u064A \u0627\u0644\u0648\u0642\u062A \u0646\u0641\u0633\u0647.", reason_en: "This nurse is already assigned to a shift at the same time." };
          req.nurses.push(n.id);
          const v = nurseView(n);
          const full = req.nurses.length >= req.extra;
          const note = [REQ_NOTE.assigned[0] + ": " + n.id + " \xB7 " + v.qual_ar + " \xB7 " + v.pool_ar, REQ_NOTE.assigned[1] + ": " + n.id + " \xB7 " + v.qual_en + " \xB7 " + v.pool_en];
          if (full) step(req, "assigned", role || "nursing", note);
          else req.history.push({ status: "approved", at: isoAmman(/* @__PURE__ */ new Date()), role: role || "nursing", note_ar: note[0], note_en: note[1] });
          log.append("request_assign", { request_id: req.id, nurse_id: n.id, shift_key: req.shift_key });
          evaluateAlerts("assign");
          bump();
          return requestView(req);
        }
        function confirmRequest(requestId, role) {
          const req = findRequest(requestId);
          feedOk();
          if (req.status !== "assigned") throw { status: 409, reason_ar: "\u0644\u0627 \u064A\u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0625\u0644\u0627 \u0628\u0639\u062F \u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636.", reason_en: "An assignment can be confirmed only after a nurse is assigned." };
          step(req, "confirmed", role || "nursing");
          extras[req.shift_key] = (extras[req.shift_key] || 0) + req.extra;
          log.append("request_confirm", { request_id: req.id, shift_key: req.shift_key, extra: req.extra });
          recompute("confirm");
          return requestView(req);
        }
        function startRequest(requestId, role) {
          const req = findRequest(requestId);
          feedOk();
          if (req.status !== "confirmed") throw { status: 409, reason_ar: "\u0644\u0627 \u062A\u0628\u062F\u0623 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0625\u0644\u0627 \u0628\u0639\u062F \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641.", reason_en: "The shift can start only after the assignment is confirmed." };
          step(req, "on_shift", role || "icu");
          log.append("request_start", { request_id: req.id, shift_key: req.shift_key });
          bump();
          return requestView(req);
        }
        function cancelRequest(requestId, role) {
          const req = findRequest(requestId);
          feedOk();
          if (!["pending", "approved", "assigned"].includes(req.status)) throw { status: 409, reason_ar: "\u0644\u0627 \u064A\u064F\u0644\u063A\u0649 \u0627\u0644\u0637\u0644\u0628 \u0628\u0639\u062F \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0623\u0648 \u0625\u063A\u0644\u0627\u0642\u0647.", reason_en: "A request cannot be cancelled once it is confirmed or closed." };
          const planned = OPEN_REQ.includes(req.status);
          step(req, "cancelled", role || "icu");
          log.append("request_cancel", { request_id: req.id, shift_key: req.shift_key });
          if (planned) {
            refreshPlanned();
            evaluateAlerts("request_cancel");
          }
          bump();
          return requestView(req);
        }
        function ledgerView() {
          const mean = engine.ledgerMean(ledger);
          return { a: ledger.a, b: ledger.b, mean, mean_pct: Math.round(mean * 100), calls: ledger.calls, reported: ledger.reported, arrived: ledger.arrived };
        }
        function orLedgerView() {
          const mean = orLedger.a / (orLedger.a + orLedger.b);
          return {
            a: orLedger.a,
            b: orLedger.b,
            mean: Math.round(mean * 1e4) / 1e4,
            mean_pct: Math.round(mean * 1e3) / 10,
            lists: orLedger.lists,
            booked: orLedger.booked,
            cancelled: orLedger.cancelled
          };
        }
        function opView(op) {
          const start = message.parseWall(op.start);
          const end = new Date(start.getTime() + op.duration_min * 6e4);
          return {
            n: op.n,
            type: op.type,
            type_ar: OR_TYPE_AR[op.type],
            type_en: text.OR_TYPE_EN[op.type],
            start_key: text.wallKey(start),
            start_label_ar: text.wallLabelAr(start),
            start_label_en: text.wallLabelEn(start),
            duration_min: op.duration_min,
            icu_at_label_ar: text.wallLabelAr(end),
            icu_at_label_en: text.wallLabelEn(end)
          };
        }
        function orScriptView() {
          return hakeem.scriptedOps(clock).map((op, k) => {
            const start = message.parseWall(op.start);
            return { n: k + 1, type: op.type, type_ar: OR_TYPE_AR[op.type], type_en: text.OR_TYPE_EN[op.type], start_label_ar: text.wallLabelAr(start), start_label_en: text.wallLabelEn(start), duration_min: op.durationMin };
          });
        }
        function paramEntries(cfg) {
          return Object.keys(cfg).map((key) => {
            const e = cfg[key];
            return { key, value: e.value, label_ar: e.label_ar, source_ar: e.source_ar, kind: e.kind, range: e.range.slice() };
          });
        }
        function unitNow() {
          const hour = network.nowShiftHour(clock);
          const wall = new Date(clock.getTime() + engine.TZ_OFFSET_MIN * 6e4);
          let day = Date.UTC(wall.getUTCFullYear(), wall.getUTCMonth(), wall.getUTCDate());
          if (hour === 23 && wall.getUTCHours() < 7) day -= 864e5;
          const startAt = new Date(day + hour * 36e5 - engine.TZ_OFFSET_MIN * 6e4);
          const a = text.amman(startAt);
          const end = pad((hour + 8) % 24) + ":00", start = pad(hour) + ":00";
          const roster = hour === 7 ? settings.rosterDay : hour === 15 ? settings.rosterEve : settings.rosterNight;
          const staffed = Math.min(settings.capacity, roster * settings.ratio), now = censusNow();
          return {
            label_ar: a.weekday + " " + a.dmy + " \xB7 \u0645\u0646 " + start + " \u062D\u062A\u0649 " + end,
            label_en: text.weekdayEn(a.weekday) + " " + a.dmy + " \xB7 " + start + " to " + end,
            date_dmy: a.dmy,
            start,
            end,
            roster,
            staffed_beds: staffed,
            census: now,
            // contract §3.6: printed as they are (the browser never subtracts or divides)
            free_staffed: staffed - now,
            occupancy_pct: Math.round(now * 100 / settings.capacity)
          };
        }
        function timesView() {
          const shifts = engine.shiftStarts(clock, 9);
          const t = shifts[engine.tonightIndex(shifts)];
          const w = text.amman(clock);
          const short = (ar) => text.weekdayEn(ar).slice(0, 3);
          return {
            scenario: CLOCK_ISO,
            scenario_label_ar: "\u0648\u0642\u062A \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648: " + w.weekday + " " + w.dmy + " \xB7 " + w.hhmm,
            scenario_label_en: "Scenario time: " + short(w.weekday) + " " + w.dmy + " \xB7 " + w.hhmm,
            engine_run_at: engineRunAt,
            data_at: lastDataAt,
            tonight_label_ar: t ? "\u0627\u0644\u0644\u064A\u0644\u0629 \xB7 " + t.weekday + " " + t.dmy : null,
            tonight_label_en: t ? "Tonight \xB7 " + short(t.weekday) + " " + t.dmy : null
          };
        }
        function signalView(s) {
          return {
            id: s.id,
            received_at: s.received_at,
            counts: Object.assign({}, s.counts),
            total: s.total,
            cause: s.cause,
            eta_min: s.eta_min,
            acks_aa: s.acks_aa,
            arrived: s.arrived,
            status: s.status,
            ack_at: s.ack_at,
            replaces: s.replaces,
            replaced_by: s.replaced_by,
            cancelled_at: s.cancelled_at
          };
        }
        function signalOf(id) {
          const s = signals.find((x) => x.id === id);
          return s ? signalView(s) : null;
        }
        function snapshot() {
          const cap = settings.capacity, ratio = settings.ratio;
          const hhmm = isoAmman(clock).slice(11, 16);
          return {
            version,
            mode: "SIMULATION",
            clock: CLOCK_ISO,
            clock_label_ar: text.wallLabelAr(clock),
            clock_label_en: text.wallLabelEn(clock),
            times: timesView(),
            hospital: { id: SELF_HOSPITAL.id, name_ar: SELF_HOSPITAL.name_ar, name_en: "Hospital " + SELF_HOSPITAL.id },
            unit: {
              name_ar: "\u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629",
              name_en: "ICU",
              capacity: cap,
              ratio,
              label_ar: "\u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629 \xB7 " + bedsAr(cap) + " \xB7 " + ratioAr(ratio),
              label_en: "ICU \xB7 " + text.bedsEn(cap) + " \xB7 " + text.ratioEn(ratio),
              now: unitNow()
            },
            feed: {
              connected: feedConnected,
              changed_at: feedChangedAt,
              last_message_at: lastMessageAt,
              stale: !feedConnected,
              updated_clock: hhmm,
              reason_ar: feedConnected ? null : FEED_CUT_REASON,
              reason_en: feedConnected ? null : FEED_CUT_REASON_EN
            },
            stop_message_ar: feedConnected ? null : "\u0627\u0646\u0642\u0637\u0639 \u062E\u0637 \u062D\u0643\u064A\u0645 \u0627\u0644\u0633\u0627\u0639\u0629 " + hhmm + ". \u062A\u0648\u0642\u0651\u0641 \u0627\u0644\u062A\u0648\u0642\u0639: \u0644\u0627 \u0623\u0631\u0642\u0627\u0645 \u062D\u062A\u0649 \u064A\u0639\u0648\u062F \u0627\u0644\u062E\u0637\u060C \u0648\u0644\u0627 \u064A\u0642\u0628\u0644 \u062A\u0628\u064A\u0627\u0646 \u0625\u0634\u0627\u0631\u0627\u062A \u062C\u062F\u064A\u062F\u0629.",
            stop_message_en: feedConnected ? null : "The Hakeem feed was cut at " + hhmm + ". The forecast has stopped: no numbers until the feed is back, and no new signals are accepted.",
            // p_short_delta (art direction swap §5): the change shown in the delta badge, in whole points between the two
            // printed percents, so «+19 نقطة» always matches «31%» and «كان 12%».
            forecast: forecast ? Object.assign({}, forecast, {
              shifts: forecast.shifts.map((s, i) => Object.assign({}, s, {
                p_short_delta: previous && previous[i] ? Number(s.p_short.toFixed(0)) - Number(previous[i].p_short.toFixed(0)) : null
              })),
              previous: previous ? { shifts: previous, paths: previousPaths } : null
            }) : null,
            contrib: contrib ? JSON.parse(JSON.stringify(contrib)) : null,
            decisions: decisions ? JSON.parse(JSON.stringify(decisions)) : null,
            alerts: alerts.map(alertView),
            alert_policy: alertPolicy(),
            settings: settingsView(),
            planning_preview: planningPreview ? planningPreview.map((x) => Object.assign({}, x, { nurses: x.nurses.slice() })) : null,
            calls: CALLS.map((c) => Object.assign({}, c)),
            signals: signals.map(signalView),
            ledger: ledgerView(),
            requests: requests.map(requestView),
            nurse_pool: nursePoolView(),
            // planned_out: approved transfers not yet left («مشروط بالتنفيذ»); the census moves at «غادر» only
            census: { base: CENSUS_BASE, admitted: census.admitted, discharged: census.discharged, transferred_out: census.transferred_out, now: censusNow(), planned_out: plannedOut() },
            census_updates: censusUpdates.map((b) => Object.assign({}, b)),
            or_lists: orLists.map((l) => ({
              id: l.id,
              received_at: l.received_at,
              total: l.total,
              acks_aa: l.acks_aa,
              cancelled: l.cancelled,
              reconciled_at: l.reconciled_at,
              corrections: l.corrections.map((c) => Object.assign({}, c)),
              ops: l.ops.map(opView)
            })),
            or_ledger: orLedgerView(),
            // night build §5.9: where each ledger started, so the reliability page can draw before and after
            ledger_priors: { amb: { a: engine.ledgerInit({}).a, b: engine.ledgerInit({}).b }, or: { a: engine.orLedgerInit().a, b: engine.orLedgerInit().b } },
            or_script: orScriptView(),
            network: net ? JSON.parse(JSON.stringify(net)) : null,
            transfers: transfers.map(transferView),
            params: paramEntries(engine.CONFIG).concat(paramEntries(engine.M6_CONFIG)),
            hl7_recent: hl7Recent.map((r) => Object.assign({}, r)),
            choices: {
              causes: message.CAUSES.map((c) => ({ code: c.code, label_ar: c.label_ar, label_en: text.CAUSE_EN[c.code] })),
              etas: message.ETAS.map((e) => ({ min: e.min, label_ar: e.label_ar, label_en: e.min === 60 ? "an hour or more" : e.min + " minutes" })),
              max_per_colour: 60,
              or_types: message.OR_TYPES.map((t) => ({ code: t.code, label_ar: t.label_ar, label_en: text.OR_TYPE_EN[t.code] }))
            },
            log_recent: log.tail(20).reverse()
          };
        }
        function decideCard(body, role) {
          if (!feedConnected) throw { status: 503, reason_ar: FEED_CUT_REASON, reason_en: FEED_CUT_REASON_EN };
          const card = body.card, option = body.option, decision = body.decision;
          if (!["tonight", "nursing", "network"].includes(card) || !["none", "nurse", "move"].includes(option) || !["approve", "decline"].includes(decision)) {
            throw { status: 400, reason_ar: "\u0627\u0644\u0642\u0631\u0627\u0631 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645.", reason_en: "The decision could not be read." };
          }
          const opt = decisions ? decisions.options.find((o) => o.id === option) : null;
          let effect = null;
          if (decision === "approve" && option === "nurse" && card === "tonight") effect = { request: createRequest(decisions.shift_key, 1, role || "icu") };
          else if (card === "nursing" && option === "nurse") {
            const q = requests.filter((x) => x.status === "pending" && x.shift_key === (decisions && decisions.shift_key)).pop();
            if (!q) throw { status: 409, reason_ar: "\u0644\u0627 \u0637\u0644\u0628 \u0645\u0645\u0631\u0636 \u064A\u0646\u062A\u0638\u0631 \u0642\u0631\u0627\u0631\u064B\u0627 \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629.", reason_en: "No nurse request is waiting for this shift." };
            effect = { request: decideRequest(q.id, decision, role || "nursing") };
          } else if (card === "network" && option === "move") {
            if (!suggestion) throw { status: 409, reason_ar: "\u0644\u0627 \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0627\u0644\u0622\u0646.", reason_en: "There is no transfer suggestion now." };
            effect = { transfer: decideTransfer(suggestion.id, decision, role || "beds") };
          }
          log.append("decision", { card, option, decision, p_short: opt ? opt.p_short : null });
          bump();
          return { card, option, decision, p_short: opt ? opt.p_short : null, effect };
        }
        return {
          get version() {
            return version;
          },
          simClock: () => clock,
          nextId,
          nextSignalId,
          onHl7,
          recompute,
          reconcile,
          reconcileOrList,
          checkCensus,
          censusBatch,
          decideTransfer,
          createRequest,
          decideRequest,
          setFeed,
          reset,
          snapshot,
          stop: cancelTimer,
          whatif,
          ackAlert,
          setPlanning,
          setUnits,
          settingsView,
          decideCard,
          // fix plan (Wed 2/12)
          assignRequest,
          confirmRequest,
          startRequest,
          cancelRequest,
          advanceTransfer,
          correctOrList,
          previewUnits,
          signalOf
        };
      }
      module.exports = { createState, CLOCK, CLOCK_ISO, bedsAr, ratioAr, nursesAr, statusAr };
    }
  });

  // src/sim/ems.js
  var require_ems = __commonJS({
    "src/sim/ems.js"(exports, module) {
      "use strict";
      init_globals();
      var crypto = require_crypto();
      var msg = require_message();
      var mllp = require_mllp();
      function validateCall(c) {
        c = c || {};
        const counts = [c.red, c.yellow, c.green];
        if (!counts.every((n) => Number.isInteger(n) && n >= 0 && n <= 60)) {
          return { ok: false, reason_ar: "\u0639\u062F\u062F \u0627\u0644\u0645\u0631\u0636\u0649 \u0644\u0643\u0644 \u0644\u0648\u0646 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627 \u0645\u0646 0 \u0625\u0644\u0649 60." };
        }
        if (counts[0] + counts[1] + counts[2] < 1) return { ok: false, reason_ar: "\u0623\u062F\u062E\u0644 \u0645\u0631\u064A\u0636\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644." };
        if (!msg.SIGNAL_ID.test(String(c.signalId))) return { ok: false, reason_ar: "\u0631\u0642\u0645 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D." };
        if (!msg.CAUSES.some((x) => x.code === c.cause)) return { ok: false, reason_ar: "\u0633\u0628\u0628 \u0627\u0644\u062D\u0627\u062F\u062B \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641." };
        if (![15, 30, 45, 60].includes(c.etaMin)) return { ok: false, reason_ar: "\u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644 \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 15 \u0623\u0648 30 \u0623\u0648 45 \u0623\u0648 60 \u062F\u0642\u064A\u0642\u0629." };
        return { ok: true, reason_ar: "" };
      }
      function buildPrealert({ signalId, red, yellow, green, cause, etaMin, at }) {
        const order = [];
        for (let i = 0; i < red; i++) order.push("red");
        for (let i = 0; i < yellow; i++) order.push("yellow");
        for (let i = 0; i < green; i++) order.push("green");
        const total = order.length;
        return order.map((triage, k) => {
          const index = k + 1;
          const controlId = signalId + "-" + index;
          return { controlId, triage, index, raw: msg.a14({ at, controlId, signalId, index, total, triage, cause, etaMin }) };
        });
      }
      function buildCancel({ signalId, reason, replacedBy, at }) {
        return { controlId: signalId + "-X", raw: msg.a27({ at: at || /* @__PURE__ */ new Date(), signalId, reason, replacedBy }) };
      }
      async function sendCancel(o, { port = 2575, timeoutMs = 5e3, at = /* @__PURE__ */ new Date() } = {}) {
        if (!msg.SIGNAL_ID.test(String(o.signalId)) || msg.CANCEL_REASONS.indexOf(o.reason) < 0 || o.reason === "UPDATE" && !msg.SIGNAL_ID.test(String(o.replacedBy))) {
          const e = new Error("bad cancel");
          e.code = "EINVAL";
          throw e;
        }
        const built = buildCancel(Object.assign({}, o, { at }));
        const replies = await mllp.request([built.raw], { port, timeoutMs });
        const a = msg.parseAck(replies[0]);
        const ack = { control_id: built.controlId, code: a.code };
        if (a.code === "AR") ack.reason_ar = a.reason;
        return { signal_id: o.signalId, ack };
      }
      function defaultSignalId(at) {
        return "EMS-" + msg.ts(at).slice(2) + "-" + crypto.randomBytes(2).toString("hex").toUpperCase();
      }
      async function sendPrealert(call, { port = 2575, timeoutMs = 5e3, at = /* @__PURE__ */ new Date() } = {}) {
        const v = validateCall(call);
        if (!v.ok) {
          const e = new Error(v.reason_ar);
          e.code = "EINVAL";
          e.reason_ar = v.reason_ar;
          throw e;
        }
        const built = buildPrealert(Object.assign({}, call, { at }));
        const replies = await mllp.request(built.map((b) => b.raw), { port, timeoutMs });
        const acks = replies.map((r, i) => {
          const a = msg.parseAck(r);
          const o = { control_id: built[i].controlId, code: a.code };
          if (a.code === "AR") o.reason_ar = a.reason;
          return o;
        });
        return { signal_id: call.signalId, acks };
      }
      function cli(argv) {
        const usage = (m) => {
          process.stderr.write(m + "\n");
          process.exit(2);
        };
        const o = { red: 0, yellow: 0, green: 0, cause: void 0, eta: void 0, port: 2575, signal: void 0 };
        const known = ["--red", "--yellow", "--green", "--cause", "--eta", "--port", "--signal"];
        for (let i = 0; i < argv.length; i += 2) {
          const k = argv[i], val = argv[i + 1];
          if (!known.includes(k)) usage("\u062E\u064A\u0627\u0631 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A: --red --yellow --green --cause --eta --port --signal");
          if (val === void 0) usage("\u0627\u0644\u062E\u064A\u0627\u0631 " + k + " \u064A\u062D\u062A\u0627\u062C \u0642\u064A\u0645\u0629.");
          const key = k.slice(2);
          if (["red", "yellow", "green", "eta", "port"].includes(key)) {
            if (!/^\d+$/.test(val)) usage("\u0627\u0644\u0642\u064A\u0645\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0631\u0642\u0645\u064B\u0627 \u0635\u062D\u064A\u062D\u064B\u0627: " + k);
            o[key] = Number(val);
          } else o[key] = val;
        }
        if (!(o.port >= 1 && o.port <= 65535)) usage("\u0631\u0642\u0645 \u0627\u0644\u0645\u0646\u0641\u0630 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D.");
        const at = /* @__PURE__ */ new Date();
        const call = { signalId: o.signal || defaultSignalId(at), red: o.red, yellow: o.yellow, green: o.green, cause: o.cause, etaMin: o.eta };
        const v = validateCall(call);
        if (!v.ok) usage(v.reason_ar);
        sendPrealert(call, { port: o.port, at }).then((r) => {
          let aa = 0;
          for (const a of r.acks) {
            if (a.code === "AA") aa++;
            process.stdout.write(a.control_id + "  " + a.code + (a.reason_ar ? "  " + a.reason_ar : "") + "\n");
          }
          process.stdout.write("AA: " + aa + " of " + r.acks.length + "\n");
          process.exitCode = aa === r.acks.length ? 0 : 1;
        }, (e) => {
          if (e.code === "ECONNREFUSED") {
            process.stderr.write("connection refused (127.0.0.1:" + o.port + ") \xB7 \u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644: \u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639 \u0623\u0648 \u062A\u0628\u064A\u0627\u0646 \u0644\u0627 \u064A\u0639\u0645\u0644.\n");
          } else process.stderr.write(String(e.message) + "\n");
          process.exitCode = 3;
        });
      }
      module.exports = { validateCall, buildPrealert, sendPrealert, buildCancel, sendCancel, defaultSignalId };
      if (__require.main === module) cli(process.argv.slice(2));
    }
  });

  // config/rbac.json
  var require_rbac = __commonJS({
    "config/rbac.json"(exports, module) {
      module.exports = {
        about: 'Fix plan \xA72 (Wed 2/12) over night build \xA73.4. A = act, V = view, - = no access. Each role has a workspace (its menu, home first); the matrix holds exactly those pages plus \xAB\u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A \u0648\u0645\u0635\u0627\u062F\u0631\u0647\u0627\xBB (assumptions) as V for icu, nursing and beds (opened from \xAB\u0645\u0635\u0627\u062F\u0631 \u0627\u0644\u0623\u0631\u0642\u0627\u0645\xBB). Labels and reasons live in console/i18n/{ar,en}.json; the server enforces this file on every endpoint and scopes GET /state by the lists under "state" (src/server/scope.js).',
        roles: [
          "ems",
          "icu",
          "nursing",
          "beds",
          "admin",
          "super"
        ],
        homes: {
          ems: "ems-new",
          icu: "tonight",
          nursing: "risk",
          beds: "network",
          admin: "units",
          super: "health"
        },
        workspaces: {
          ems: [
            "ems-new",
            "ems-sent"
          ],
          icu: [
            "tonight",
            "hours72",
            "incoming",
            "myrequests",
            "briefing"
          ],
          nursing: [
            "risk",
            "requests",
            "whatif",
            "hours72",
            "ledger"
          ],
          beds: [
            "network",
            "transfers",
            "capacity"
          ],
          admin: [
            "units",
            "planning",
            "users",
            "audit"
          ],
          super: [
            "health",
            "hakeem",
            "hospitals",
            "assumptions",
            "audit"
          ]
        },
        sections: [
          {
            id: "forecast",
            pages: [
              "risk",
              "tonight",
              "hours72",
              "whatif"
            ]
          },
          {
            id: "signals",
            pages: [
              "ems-new",
              "ems-sent",
              "incoming"
            ]
          },
          {
            id: "decisions",
            pages: [
              "requests",
              "myrequests",
              "network",
              "transfers",
              "capacity"
            ]
          },
          {
            id: "reports",
            pages: [
              "briefing",
              "ledger"
            ]
          },
          {
            id: "admin",
            pages: [
              "units",
              "planning",
              "users"
            ]
          },
          {
            id: "platform",
            pages: [
              "health",
              "hakeem",
              "hospitals",
              "assumptions",
              "audit"
            ]
          }
        ],
        pages: {
          risk: {
            ems: "-",
            icu: "-",
            nursing: "A",
            beds: "-",
            admin: "-",
            super: "-"
          },
          tonight: {
            ems: "-",
            icu: "A",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "-"
          },
          hours72: {
            ems: "-",
            icu: "A",
            nursing: "V",
            beds: "-",
            admin: "-",
            super: "-"
          },
          whatif: {
            ems: "-",
            icu: "-",
            nursing: "A",
            beds: "-",
            admin: "-",
            super: "-"
          },
          "ems-new": {
            ems: "A",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "-"
          },
          "ems-sent": {
            ems: "A",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "-"
          },
          incoming: {
            ems: "-",
            icu: "A",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "-"
          },
          requests: {
            ems: "-",
            icu: "-",
            nursing: "A",
            beds: "-",
            admin: "-",
            super: "-"
          },
          myrequests: {
            ems: "-",
            icu: "A",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "-"
          },
          network: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "A",
            admin: "-",
            super: "-"
          },
          transfers: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "A",
            admin: "-",
            super: "-"
          },
          capacity: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "V",
            admin: "-",
            super: "-"
          },
          briefing: {
            ems: "-",
            icu: "V",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "-"
          },
          ledger: {
            ems: "-",
            icu: "-",
            nursing: "V",
            beds: "-",
            admin: "-",
            super: "-"
          },
          units: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "A",
            super: "-"
          },
          planning: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "A",
            super: "-"
          },
          users: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "A",
            super: "-"
          },
          health: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "V"
          },
          hakeem: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "A"
          },
          hospitals: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "-",
            super: "V"
          },
          assumptions: {
            ems: "-",
            icu: "V",
            nursing: "V",
            beds: "V",
            admin: "-",
            super: "V"
          },
          audit: {
            ems: "-",
            icu: "-",
            nursing: "-",
            beds: "-",
            admin: "V",
            super: "V"
          }
        },
        acts: {
          tonight: [
            "icu"
          ],
          whatif: [
            "nursing"
          ],
          "ems-new": [
            "ems"
          ],
          "ems-sent": [
            "ems"
          ],
          incoming: [
            "icu"
          ],
          "requests:create": [
            "icu"
          ],
          "requests:decide": [
            "nursing"
          ],
          "requests:assign": [
            "nursing"
          ],
          "requests:confirm": [
            "nursing"
          ],
          "requests:start": [
            "icu"
          ],
          "requests:cancel": [
            "icu"
          ],
          alerts: [
            "nursing"
          ],
          network: [
            "beds"
          ],
          transfers: [
            "beds"
          ],
          units: [
            "admin"
          ],
          users: [
            "admin"
          ],
          planning: [
            "admin"
          ],
          hakeem: [
            "super"
          ]
        },
        endpoints: {
          "GET /log": {
            page: "audit",
            need: "V"
          },
          "POST /prealert": {
            page: "ems-new",
            need: "A"
          },
          "POST /prealert/cancel": {
            page: "ems-sent",
            need: "A",
            act: "ems-sent"
          },
          "POST /prealert/update": {
            page: "ems-sent",
            need: "A",
            act: "ems-sent"
          },
          "POST /ems/parse": {
            page: "ems-new",
            need: "A"
          },
          "POST /reconcile": {
            page: "incoming",
            need: "A"
          },
          "POST /orlist/reconcile": {
            page: "incoming",
            need: "A"
          },
          "POST /orlist/correct": {
            page: "incoming",
            need: "A"
          },
          "POST /requests": {
            page: "tonight",
            need: "A",
            act: "requests:create"
          },
          "POST /requests/decide": {
            page: "requests",
            need: "A",
            act: "requests:decide"
          },
          "POST /requests/assign": {
            page: "requests",
            need: "A",
            act: "requests:assign"
          },
          "POST /requests/confirm": {
            page: "requests",
            need: "A",
            act: "requests:confirm"
          },
          "POST /requests/start": {
            page: "myrequests",
            need: "A",
            act: "requests:start"
          },
          "POST /requests/cancel": {
            page: "myrequests",
            need: "A",
            act: "requests:cancel"
          },
          "POST /orlist": {
            page: "hakeem",
            need: "A",
            act: "hakeem"
          },
          "POST /census": {
            page: "hakeem",
            need: "A",
            act: "hakeem"
          },
          "POST /transfers/decide": {
            page: "network",
            need: "A",
            act: "network"
          },
          "POST /transfers/advance": {
            page: "transfers",
            need: "A",
            act: "transfers"
          },
          "POST /alerts/ack": {
            page: "risk",
            need: "A",
            act: "alerts"
          },
          "POST /whatif": {
            page: "whatif",
            need: "A"
          },
          "POST /settings/units": {
            page: "units",
            need: "A"
          },
          "POST /settings/units/preview": {
            page: "units",
            need: "A"
          },
          "POST /settings/planning": {
            page: "planning",
            need: "A"
          },
          "POST /users/role": {
            page: "users",
            need: "A",
            act: "users"
          },
          "POST /users/active": {
            page: "users",
            need: "A",
            act: "users"
          }
        },
        state: {
          frame: [
            "version",
            "mode",
            "role",
            "clock",
            "clock_label_ar",
            "clock_label_en",
            "times",
            "hospital"
          ],
          ems: [
            "receiver",
            "calls",
            "signals",
            "choices"
          ],
          icu: [
            "unit",
            "feed",
            "stop_message_ar",
            "stop_message_en",
            "forecast",
            "contrib",
            "decisions",
            "alerts",
            "alert_policy",
            "signals",
            "or_lists",
            "census",
            "requests",
            "ledger",
            "params",
            "choices"
          ],
          nursing: [
            "unit",
            "feed",
            "stop_message_ar",
            "stop_message_en",
            "forecast",
            "contrib",
            "decisions",
            "alerts",
            "alert_policy",
            "requests",
            "nurse_pool",
            "ledger",
            "ledger_priors",
            "or_ledger",
            "settings",
            "params",
            "signals",
            "census",
            "choices"
          ],
          beds: [
            "unit",
            "feed",
            "stop_message_ar",
            "stop_message_en",
            "network",
            "transfers",
            "census",
            "census_updates",
            "decisions",
            "params"
          ],
          admin: [
            "unit",
            "feed",
            "settings",
            "planning_preview",
            "users",
            "audit"
          ],
          super: [
            "feed",
            "health",
            "hl7_recent",
            "hospitals",
            "params",
            "audit",
            "log_recent",
            "or_script",
            "or_lists",
            "census_updates",
            "choices"
          ],
          ems_signal_fields: [
            "id",
            "received_at",
            "counts",
            "total",
            "cause",
            "eta_min",
            "acks_aa",
            "status",
            "ack_at",
            "replaces",
            "replaced_by",
            "cancelled_at"
          ]
        },
        accounts: [
          { id: "U-101", role: "icu", hospital: "A", status: "active" },
          { id: "U-102", role: "icu", hospital: "A", status: "active" },
          { id: "U-103", role: "icu", hospital: "A", status: "inactive" },
          { id: "U-201", role: "nursing", hospital: "A", status: "active" },
          { id: "U-202", role: "nursing", hospital: "A", status: "active" },
          { id: "U-301", role: "beds", hospital: "A", status: "active" },
          { id: "U-302", role: "beds", hospital: "A", status: "active" },
          { id: "U-401", role: "admin", hospital: "A", status: "active" }
        ],
        open: [
          "GET /state",
          "GET /events",
          "GET /session",
          "POST /session/signin",
          "POST /session/signout",
          "POST /session/lang",
          "POST /session/role",
          "POST /feed/disconnect",
          "POST /feed/reconnect",
          "POST /reset"
        ],
        notes: [
          'Fix plan \xA72.1: each role has one flat menu ("workspaces", home first) and the matrix holds those pages only, plus \xAB\u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A \u0648\u0645\u0635\u0627\u062F\u0631\u0647\u0627\xBB as V for icu, nursing and beds, opened from \xAB\u0645\u0635\u0627\u062F\u0631 \u0627\u0644\u0623\u0631\u0642\u0627\u0645\xBB. No \xAB\u0644\u0644\u0627\u0637\u0651\u0644\u0627\u0639\xBB stamps.',
          "The pages why, alerts, orlist and census left the matrix: \xAB\u0644\u064A\u0634 \u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0642\u0645\xBB is a panel inside Tonight and 72h, alerts live inside \xAB\u0646\u0638\u0631\u0629 \u0627\u0644\u062E\u0637\u0631\xBB (acknowledged there by nursing management) and as a banner on Tonight; the super admin sends the simulated OR list and census update from \xAB\u0627\u0644\u062A\u0643\u0627\u0645\u0644 \u0645\u0639 \u062D\u0643\u064A\u0645\xBB; the ICU records OR cancellations in \xAB\u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \u0627\u0644\u0648\u0627\u0631\u062F\u0629\xBB.",
          "The super admin has no clinical page and receives no forecast, decisions, requests, alerts or network in GET /state: hospital data stays with the hospital.",
          "GET /state is open to every session but scoped by role (config/rbac.json \u2192 state, src/server/scope.js); a session with no role receives the frame only. Civil Defence receives its calls, their acknowledgements and the scenario time, never hospital data; its signals carry no arrivals.",
          "Asking for a nurse (POST /requests) is checked against Tonight, where the ICU asks; the 72-hour page asks through the same endpoint. Starting the shift and cancelling a request sit with \xAB\u0637\u0644\u0628\u0627\u062A\u064A\xBB.",
          "POST /decisions (a decision card's approve or decline) is checked per card against the endpoint that card's action uses: Tonight \u2192 POST /requests, nursing \u2192 POST /requests/decide, network \u2192 POST /transfers/decide.",
          "An endpoint listed here that is not built yet already answers 403 to every role the matrix refuses, so nothing new is ever open.",
          "Users & roles: fictional accounts (IDs only) of this hospital; a role change or a deactivation changes this session's copy only, and at least one active admin always remains.",
          "Drawer actions (reset, feed cut and restore, switch role) and session endpoints are open to every session: \xA75.8 says the demo bar is not part of the product."
        ]
      };
    }
  });

  // console/i18n/ar.json
  var require_ar = __commonJS({
    "console/i18n/ar.json"(exports, module) {
      module.exports = {
        "app.name": "\u062A\u0628\u064A\u0627\u0646",
        "app.dir": "rtl",
        "app.lang": "ar",
        "app.switchLang": "English",
        "sim.badge": "\u0648\u0636\u0639 \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629 \xB7 \u0645\u0631\u0636\u0649 \u0648\u0647\u0645\u064A\u0648\u0646",
        "sim.voices": "\u0627\u0644\u0623\u0635\u0648\u0627\u062A \u0645\u0648\u0644\u0651\u062F\u0629",
        "signin.line": "\u0643\u0645 \u0645\u0645\u0631\u0636\u064B\u0627 \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0644\u064A\u0644\u0629\u061F \u062A\u0628\u064A\u0627\u0646 \u0628\u064A\u062D\u0633\u0628\u0647\u0627 \u0639\u0644\u0649 2,000 \u0645\u0633\u062A\u0642\u0628\u0644 \u0645\u062D\u062A\u0645\u0644.",
        "signin.enter": "\u0627\u0644\u062F\u062E\u0648\u0644 \u0639\u0628\u0631 \u062D\u0633\u0627\u0628 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 (\u0645\u062D\u0627\u0643\u0627\u0629)",
        "signin.story": "\u0634\u0627\u0647\u062F \u0627\u0644\u0639\u0631\u0636 \xB7 \u062F\u0642\u064A\u0642\u062A\u0627\u0646",
        "roles.title": "\u0627\u062E\u062A\u0631 \u062F\u0648\u0631\u0643",
        "roles.fine": "\u0645\u062D\u0627\u0643\u0627\u0629: \u0644\u0627 \u0643\u0644\u0645\u0627\u062A \u0633\u0631. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629\u060C \u0627\u0644\u062F\u062E\u0648\u0644 \u0639\u0628\u0631 \u0646\u0638\u0627\u0645 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "roles.lead": "\u0627\u0644\u0639\u0631\u0636 \u0642\u0635\u0629 \u0645\u0646 \u0623\u0631\u0628\u0639 \u062E\u0637\u0648\u0627\u062A\u060C \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628. \u0627\u0636\u063A\u0637 \u0639\u0644\u0649 \u062E\u0637\u0648\u0629 \u0644\u062A\u062F\u062E\u0644 \u0628\u062F\u0648\u0631\u0647\u0627.",
        "roles.path": "\u0645\u0633\u0627\u0631 \u0627\u0644\u0639\u0631\u0636",
        "roles.setup": "\u0627\u0644\u0625\u0639\u062F\u0627\u062F \u0648\u0627\u0644\u0645\u0646\u0635\u0651\u0629",
        "role.ems.step": "\u0628\u064A\u0628\u0639\u062A \u0646\u062F\u0627\u0621 \u0627\u0644\u0625\u0633\u0639\u0627\u0641: \u0623\u0639\u062F\u0627\u062F \u0628\u0633\u060C \u0628\u0644\u0627 \u0623\u0633\u0645\u0627\u0621.",
        "role.icu.step": "\u0628\u062A\u0634\u0648\u0641 \u0627\u0644\u062E\u0637\u0631 \u064A\u0642\u0641\u0632\u060C \u0648\u0628\u062A\u0637\u0644\u0628 \u0645\u0645\u0631\u0636 \u062A\u0627\u0633\u0639.",
        "role.nursing.step": "\u0628\u062A\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0627\u0644\u0637\u0644\u0628\u060C \u0648\u0627\u0644\u062E\u0637\u0631 \u0628\u064A\u0646\u0632\u0644.",
        "role.beds.step": "\u0628\u062A\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0646\u0642\u0644 \u0645\u0631\u064A\u0636 \u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0641\u064A\u0647 \u0645\u0643\u0627\u0646.",
        "roles.home": "\u0627\u0644\u0635\u0641\u062D\u0629 \u0627\u0644\u0623\u0648\u0644\u0649: {page}",
        "roles.signout": "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u062E\u0631\u0648\u062C",
        "role.ems.name": "\u0627\u0644\u0625\u0633\u0639\u0627\u0641 \xB7 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A",
        "role.ems.who": "\u0645\u064F\u0631\u0633\u0650\u0644 \u0623\u0648 \u0645\u0633\u0639\u0641\u060C \u062E\u0627\u0631\u062C \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "role.ems.why": "\u064A\u062D\u0648\u0651\u0644 \u0627\u0644\u0646\u062F\u0627\u0621 \u0627\u0644\u0644\u0627\u0633\u0644\u0643\u064A \u0625\u0644\u0649 \u0623\u0639\u062F\u0627\u062F \u0648\u064A\u0631\u0633\u0644\u0647\u0627 \u0644\u0644\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u062B\u0645 \u064A\u062D\u062F\u0651\u062B \u0627\u0644\u0646\u062F\u0627\u0621 \u0623\u0648 \u064A\u0644\u063A\u064A\u0647. \u0644\u0627 \u064A\u0631\u0649 \u0634\u064A\u0626\u064B\u0627 \u0645\u0646 \u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "role.icu.name": "\u0645\u0634\u0631\u0641/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \xB7 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629",
        "role.icu.who": "\u064A\u062F\u064A\u0631 \u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 \u0641\u064A \u0627\u0644\u0648\u062D\u062F\u0629",
        "role.icu.why": "\u064A\u0631\u0649 \u0627\u0644\u0644\u064A\u0644\u0629 \u0648\u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629 \u0644\u0648\u062D\u062F\u062A\u0647\u060C \u0648\u064A\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627 \u0625\u0636\u0627\u0641\u064A\u064B\u0627 \u0648\u064A\u062A\u0627\u0628\u0639 \u0637\u0644\u0628\u0647 \u062D\u062A\u0649 \u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0648\u064A\u0633\u062C\u0651\u0644 \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646 \u0641\u0639\u0644\u064B\u0627 \u0648\u0625\u0644\u063A\u0627\u0621\u0627\u062A \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A.",
        "role.nursing.name": "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "role.nursing.who": "\u0645\u062F\u064A\u0631/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "role.nursing.why": "\u062A\u0642\u0631\u0631 \u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 \u062E\u0637\u0648\u0629\u064B \u0628\u062E\u0637\u0648\u0629: \u0645\u0648\u0627\u0641\u0642\u0629\u060C \u062B\u0645 \u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636 \u0645\u0624\u0647\u0644 \u0645\u0646 \u0627\u0644\u0645\u062C\u0645\u0639\u060C \u062B\u0645 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641. \u062A\u0631\u0627\u0642\u0628 \u0627\u0644\u062E\u0637\u0631 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0639\u0628\u0631 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0648\u062A\u062E\u062A\u0628\u0631 \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648\u0647\u0627\u062A.",
        "role.beds.name": "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0633\u0631\u0651\u0629",
        "role.beds.who": "\u0645\u0646\u0633\u0651\u0642/\u0629 \u062A\u062F\u0641\u0642 \u0627\u0644\u0645\u0631\u0636\u0649",
        "role.beds.why": "\u064A\u0642\u0627\u0631\u0646 \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0645\u062A\u0627\u062D\u0629 \u0639\u0628\u0631 \u0634\u0628\u0643\u0629 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A\u060C \u0648\u064A\u0642\u0648\u062F \u0643\u0644 \u0646\u0642\u0644\u0629 \u0645\u0631\u062D\u0644\u0629\u064B \u0628\u0645\u0631\u062D\u0644\u0629\u060C \u0648\u064A\u062A\u0627\u0628\u0639 \u0627\u0644\u0633\u0639\u0629 \u0648\u0627\u0644\u0625\u0634\u063A\u0627\u0644. \u0644\u0627 \u0646\u0642\u0644 \u0628\u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629.",
        "role.admin.name": "\u0623\u062F\u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "role.admin.who": "\u0641\u0631\u064A\u0642 \u062A\u0642\u0646\u064A\u0629 \u0627\u0644\u0645\u0639\u0644\u0648\u0645\u0627\u062A \u0648\u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "role.admin.why": "\u064A\u0636\u0628\u0637 \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644 \u0648\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0639\u062A\u0628\u0627\u062A \u0627\u0644\u062A\u0646\u0628\u064A\u0647\u060C \u0648\u064A\u062F\u064A\u0631 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646 \u0648\u0623\u062F\u0648\u0627\u0631\u0647\u0645\u060C \u0648\u064A\u0642\u0631\u0623 \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642\u060C \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0641\u0642\u0637.",
        "role.super.name": "\u0633\u0648\u0628\u0631 \u0623\u062F\u0645\u0646 \xB7 \u062A\u0628\u064A\u0627\u0646",
        "role.super.who": "\u0641\u0631\u064A\u0642 \u0645\u0646\u0635\u0629 \u062A\u0628\u064A\u0627\u0646 \u0623\u0648 \u062D\u0643\u064A\u0645",
        "role.super.why": "\u064A\u0631\u0627\u0642\u0628 \u0635\u062D\u0629 \u0627\u0644\u0646\u0638\u0627\u0645 \u0648\u0627\u0644\u062A\u0643\u0627\u0645\u0644 \u0645\u0639 \u062D\u0643\u064A\u0645 \u0648\u0643\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0648\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A \u0627\u0644\u0646\u0645\u0648\u0630\u062C \u0648\u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642. \u0644\u0627 \u064A\u0631\u0649 \u0628\u064A\u0627\u0646\u0627\u062A \u0633\u0631\u064A\u0631\u064A\u0629.",
        "role.visitor.name": "\u0632\u0627\u0626\u0631",
        "section.forecast": "\u0627\u0644\u062A\u0648\u0642\u0639",
        "section.signals": "\u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A",
        "section.decisions": "\u0627\u0644\u0642\u0631\u0627\u0631\u0627\u062A",
        "section.reports": "\u0627\u0644\u062A\u0642\u0627\u0631\u064A\u0631",
        "section.admin": "\u0627\u0644\u0625\u062F\u0627\u0631\u0629",
        "section.platform": "\u0627\u0644\u0645\u0646\u0635\u0629",
        "page.risk.name": "\u0646\u0638\u0631\u0629 \u0627\u0644\u062E\u0637\u0631",
        "page.risk.purpose": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0641\u064A \u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629 \u0642\u0627\u062F\u0645\u0629\u060C \u0627\u0644\u0623\u0639\u0644\u0649 \u062E\u0637\u0631\u064B\u0627 \u0623\u0648\u0644\u064B\u0627\u060C \u0645\u0639 \u0627\u0644\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0646\u062A\u0638\u0631 \u062E\u0637\u0648\u0629 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A.",
        "page.tonight.name": "\u0627\u0644\u0644\u064A\u0644\u0629",
        "page.tonight.purpose": "\u0633\u0624\u0627\u0644 \u0648\u0627\u062D\u062F \u0628\u062C\u0648\u0627\u0628 \u0641\u064A\u0647 \u0627\u062D\u062A\u0645\u0627\u0644: \u0647\u0644 \u064A\u0643\u0641\u064A \u062C\u062F\u0648\u0644 \u0627\u0644\u0644\u064A\u0644\u0629\u061F",
        "page.hours72.name": "\u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629",
        "page.hours72.purpose": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639 \u0627\u0644\u0642\u0627\u062F\u0645\u0629 \u0643\u0645\u0631\u0648\u062D\u0629 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A\u060C \u0645\u0639 \u062E\u0637\u0631 \u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629 \u0648\u0645\u0624\u0634\u0631 \u0632\u0645\u0646\u064A.",
        "page.why.name": "\u0644\u064A\u0634 \u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0642\u0645",
        "page.why.purpose": "\u0623\u064A \u0625\u0634\u0627\u0631\u0629 \u062D\u0631\u0651\u0643\u062A \u0627\u0644\u062A\u0648\u0642\u0639\u060C \u0648\u0628\u0643\u0645. \u0627\u0644\u062B\u0642\u0629 \u062A\u0623\u062A\u064A \u0645\u0646 \u0627\u0644\u062A\u0641\u0633\u064A\u0631.",
        "page.whatif.name": "\u0645\u0627\u0630\u0627 \u0644\u0648",
        "page.whatif.purpose": "\u0627\u062E\u062A\u0628\u0631 \u0642\u0631\u0627\u0631\u064B\u0627 \u0642\u0628\u0644 \u0623\u0646 \u062A\u062A\u062E\u0630\u0647. \u0644\u0627 \u0634\u064A\u0621 \u064A\u064F\u062D\u0641\u0638.",
        "page.ems-new.name": "\u0646\u062F\u0627\u0621 \u062C\u062F\u064A\u062F",
        "page.ems-new.purpose": "\u0627\u0644\u0646\u062F\u0627\u0621 \u0627\u0644\u0644\u0627\u0633\u0644\u0643\u064A \u064A\u0635\u064A\u0631 \u0623\u0639\u062F\u0627\u062F\u0627\u064B\u060C \u062A\u0631\u0627\u062C\u0639\u0647\u0627 \u0648\u062A\u0631\u0633\u0644\u0647\u0627 \u0644\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "page.ems-sent.name": "\u0627\u0644\u0646\u062F\u0627\u0621\u0627\u062A \u0627\u0644\u0645\u0631\u0633\u0644\u0629",
        "page.ems-sent.purpose": "\u0646\u062F\u0627\u0621\u0627\u062A\u0643 \u0627\u0644\u0645\u0631\u0633\u0644\u0629: \u062D\u0627\u0644\u062A\u0647\u0627\u060C \u0648\u0645\u062A\u0649 \u0627\u0633\u062A\u0644\u0645\u0647\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0648\u062A\u062D\u062F\u064A\u062B\u0647\u0627 \u0623\u0648 \u0625\u0644\u063A\u0627\u0624\u0647\u0627.",
        "page.incoming.name": "\u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \u0627\u0644\u0648\u0627\u0631\u062F\u0629",
        "page.incoming.purpose": "\u0645\u0627 \u0648\u0635\u0644 \u0645\u0646 \u0627\u0644\u0625\u0633\u0639\u0627\u0641 \u0648\u062D\u0643\u064A\u0645 \u0648\u063A\u064A\u0651\u0631 \u0627\u0644\u062A\u0648\u0642\u0639\u060C \u0648\u062A\u0633\u062C\u064A\u0644 \u0645\u0627 \u062D\u062F\u062B \u0641\u0639\u0644\u064B\u0627: \u0643\u0645 \u0645\u0635\u0627\u0628\u064B\u0627 \u0648\u0635\u0644\u060C \u0648\u0643\u0645 \u0639\u0645\u0644\u064A\u0629 \u0623\u064F\u0644\u063A\u064A\u062A.",
        "page.orlist.name": "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "page.orlist.purpose": "\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u063A\u062F \u0627\u0644\u0645\u062D\u062C\u0648\u0632\u0629 \u0643\u0625\u0634\u0627\u0631\u0629\u060C \u0645\u0639 \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0630\u064A \u064A\u062A\u0639\u0644\u0645\u0647 \u062A\u0628\u064A\u0627\u0646.",
        "page.census.name": "\u062A\u062D\u062F\u064A\u062B\u0627\u062A \u0627\u0644\u0625\u0634\u063A\u0627\u0644",
        "page.census.purpose": "\u0627\u0644\u062F\u062E\u0648\u0644 \u0648\u0627\u0644\u062E\u0631\u0648\u062C \u0643\u0623\u0639\u062F\u0627\u062F: \u0631\u0633\u0627\u0626\u0644 ADT \u0628\u0644\u0627 \u0647\u0648\u064A\u0629.",
        "page.requests.name": "\u0627\u0644\u0637\u0644\u0628\u0627\u062A",
        "page.requests.purpose": "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 \u0627\u0644\u0625\u0636\u0627\u0641\u064A\u064A\u0646 \u0628\u062E\u0637\u0648\u0627\u062A\u0647\u0627: \u0645\u0648\u0627\u0641\u0642\u0629\u060C \u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636 \u0645\u0624\u0647\u0644\u060C \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641\u060C \u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629.",
        "page.alerts.name": "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A",
        "page.alerts.purpose": "\u0627\u0644\u062E\u0637\u0631 \u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0639\u062A\u0628\u0629: \u0645\u0646 \u0623\u064F\u0628\u0644\u063A\u060C \u0648\u0645\u062A\u0649.",
        "page.network.name": "\u0627\u0644\u0634\u0628\u0643\u0629",
        "page.network.purpose": "\u0623\u064A\u0646 \u064A\u064F\u0631\u062C\u0651\u062D \u0648\u062C\u0648\u062F \u0633\u0631\u064A\u0631 \u0644\u0647 \u0645\u0645\u0631\u0636\u060C \u0639\u0628\u0631 6 \u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0648\u0647\u0645\u064A\u0629\u060C \u062E\u0644\u0627\u0644 72 \u0633\u0627\u0639\u0629.",
        "page.transfers.name": "\u0627\u0644\u0646\u0642\u0644\u0627\u062A",
        "page.transfers.purpose": "\u0627\u0644\u0646\u0642\u0644\u0627\u062A \u0628\u0645\u0631\u0627\u062D\u0644\u0647\u0627 \u0645\u0646 \u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D \u062D\u062A\u0649 \u0627\u0644\u0648\u0635\u0648\u0644\u061B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u064A\u062A\u063A\u064A\u0651\u0631 \u0639\u0646\u062F \u0627\u0644\u0645\u063A\u0627\u062F\u0631\u0629 \u0641\u0642\u0637.",
        "page.briefing.name": "\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "page.briefing.purpose": "\u0635\u0641\u062D\u0629 A4 \u0648\u0627\u062D\u062F\u0629 \u0644\u0644\u062A\u0633\u0644\u064A\u0645: \u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0644\u064A\u0644\u0629 \u0648\u0645\u0627 \u063A\u064A\u0651\u0631\u0647\u0627 \u0648\u0623\u0648\u0642\u0627\u062A \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637.",
        "page.ledger.name": "\u0633\u062C\u0644 \u0627\u0644\u0645\u0648\u062B\u0648\u0642\u064A\u0629",
        "page.ledger.purpose": "\u0643\u064A\u0641 \u064A\u062A\u0639\u0644\u0645 \u062A\u0628\u064A\u0627\u0646 \u0645\u0646 \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A: \u0643\u0645 \u064A\u0635\u0644 \u0641\u0639\u0644\u064B\u0627 \u0645\u0646 \u0645\u0635\u0627\u0628\u064A \u0627\u0644\u0625\u0633\u0639\u0627\u0641\u060C \u0648\u0643\u0645 \u064A\u064F\u0644\u063A\u0649 \u0645\u0646 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A.",
        "page.units.name": "\u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644",
        "page.units.purpose": "\u0627\u0644\u0633\u0639\u0629 \u0648\u0646\u0633\u0628\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0648\u062C\u062F\u0648\u0644 \u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649. \u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u0645\u0633\u0648\u062F\u0629: \u062A\u0631\u0649 \u0623\u062B\u0631\u0647 \u0639\u0644\u0649 \u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629 \u0628\u062A\u0627\u0631\u064A\u062E\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642\u060C \u0648\u064A\u0633\u0631\u064A \u0639\u0644\u0649 \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637.",
        "page.users.name": "\u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u0648\u0646 \u0648\u0627\u0644\u0623\u062F\u0648\u0627\u0631",
        "page.users.purpose": "\u062D\u0633\u0627\u0628\u0627\u062A \u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 (\u0623\u0631\u0642\u0627\u0645 \u0628\u0644\u0627 \u0623\u0633\u0645\u0627\u0621): \u0627\u0628\u062D\u062B\u060C \u0648\u063A\u064A\u0651\u0631 \u0627\u0644\u062F\u0648\u0631\u060C \u0648\u0639\u0637\u0651\u0644 \u0627\u0644\u062D\u0633\u0627\u0628\u060C \u0644\u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637.",
        "page.planning.name": "\u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A",
        "page.planning.purpose": "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0628\u0643\u0644\u0627\u0645 \u0648\u0627\u0636\u062D\u060C \u0648\u0643\u0645 \u0645\u0646\u0627\u0648\u0628\u0629 \u064A\u063A\u064A\u0651\u0631\u060C \u0648\u0639\u062A\u0628\u0627\u062A \u0627\u0644\u062A\u0646\u0628\u064A\u0647.",
        "page.health.name": "\u0635\u062D\u0629 \u0627\u0644\u0646\u0638\u0627\u0645",
        "page.health.purpose": "\u0647\u0644 \u0627\u0644\u062E\u062F\u0645\u0629 \u062A\u0639\u0645\u0644\u060C \u0648\u0647\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u062D\u062F\u064A\u062B\u0629\u060C \u0648\u0647\u0644 \u0627\u0644\u0645\u062D\u0631\u0643 \u0635\u0627\u0644\u062D \u0644\u0625\u0646\u062A\u0627\u062C \u062A\u0648\u0642\u0639\u060C \u0645\u0639 \u0627\u0644\u0625\u0635\u062F\u0627\u0631\u0627\u062A \u0648\u0622\u062E\u0631 \u0641\u062D\u0635.",
        "page.hakeem.name": "\u0627\u0644\u062A\u0643\u0627\u0645\u0644 \u0645\u0639 \u062D\u0643\u064A\u0645",
        "page.hakeem.purpose": "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0648\u0631\u0633\u0627\u0626\u0644 HL7\u060C \u0648\u0625\u0631\u0633\u0627\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0648\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0628\u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629.",
        "page.assumptions.name": "\u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u0627\u062A \u0648\u0645\u0635\u0627\u062F\u0631\u0647\u0627",
        "page.assumptions.purpose": "\u0643\u0644 \u0631\u0642\u0645 \u064A\u0628\u0646\u064A \u0639\u0644\u064A\u0647 \u062A\u0628\u064A\u0627\u0646 \u062A\u0648\u0642\u0639\u0647: \u0627\u0633\u0645\u0647 \u0648\u0642\u064A\u0645\u062A\u0647 \u0648\u0646\u0648\u0639 \u0645\u0635\u062F\u0631\u0647 \u0648\u0645\u0635\u062F\u0631\u0647.",
        "page.hospitals.name": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A",
        "page.hospitals.purpose": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0633\u062A\u062E\u062F\u0645 \u062A\u0628\u064A\u0627\u0646: \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0648\u062D\u062F\u0627\u062B\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u062D\u0627\u0644\u0629 \u0627\u0644\u062A\u0643\u0627\u0645\u0644\u060C \u0648\u062A\u0641\u0627\u0635\u064A\u0644 \u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649.",
        "page.audit.name": "\u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642",
        "page.audit.purpose": "\u0643\u0644 \u0625\u062C\u0631\u0627\u0621: \u0645\u0646 \u0642\u0627\u0645 \u0628\u0647 \u0648\u062F\u0648\u0631\u0647 \u0648\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0627\u0644\u0648\u0642\u062A\u060C \u0648\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0639\u0646\u062F \u0627\u0644\u0641\u062A\u062D.",
        "act.tonight": "\u0637\u0644\u0628 \u0645\u0645\u0631\u0636",
        "act.whatif": "\u062A\u062C\u0631\u0628\u0629 \u0633\u064A\u0646\u0627\u0631\u064A\u0648",
        "act.ems-new": "\u0625\u0631\u0633\u0627\u0644 \u0646\u062F\u0627\u0621",
        "act.incoming": "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0648\u0635\u0648\u0644",
        "act.orlist": "\u062A\u0634\u063A\u064A\u0644 \u0645\u062D\u0627\u0643\u064A \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "act.census": "\u062A\u0634\u063A\u064A\u0644 \u0645\u062D\u0627\u0643\u064A \u0627\u0644\u0625\u0634\u063A\u0627\u0644",
        "act.requests:create": "\u0637\u0644\u0628 \u0645\u0645\u0631\u0636",
        "act.requests:decide": "\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0639\u0644\u0649 \u0637\u0644\u0628 \u0623\u0648 \u0631\u0641\u0636\u0647",
        "act.alerts": "\u062A\u0623\u0643\u064A\u062F \u062A\u0646\u0628\u064A\u0647",
        "act.network": "\u0642\u0631\u0627\u0631 \u0646\u0642\u0644",
        "act.units": "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644",
        "act.users": "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0645\u0633\u062A\u062E\u062F\u0645\u064A\u0646",
        "act.planning": "\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A",
        "act.hakeem": "\u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u062D\u0627\u0643\u064A\u0627\u062A",
        "rbac.denied": "\u062F\u0648\u0631 \xAB{role}\xBB \u0644\u0627 \u064A\u0645\u0644\u0643 \u0635\u0644\u0627\u062D\u064A\u0629 {act} \u0641\u064A \xAB{page}\xBB.",
        "rbac.signin": "\u0633\u062C\u0651\u0644 \u0627\u0644\u062F\u062E\u0648\u0644 \u0648\u0627\u062E\u062A\u0631 \u062F\u0648\u0631\u064B\u0627 \u0623\u0648\u0644\u064B\u0627.",
        "access.A": "\u064A\u062A\u0635\u0631\u0641",
        "access.V": "\u064A\u0637\u0651\u0644\u0639",
        "access.-": "\u0644\u0627 \u0648\u0635\u0648\u0644",
        "drawer.open": "\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629",
        "drawer.note": "\u0644\u064A\u0633\u062A \u062C\u0632\u0621\u064B\u0627 \u0645\u0646 \u0627\u0644\u0646\u0638\u0627\u0645",
        "drawer.reset": "\u0625\u0639\u0627\u062F\u0629 \u0636\u0628\u0637 \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629",
        "drawer.feedCut": "\u0627\u0642\u0637\u0639 \u062E\u0637 \u062D\u0643\u064A\u0645",
        "drawer.feedRestore": "\u0623\u0639\u062F \u0648\u0635\u0644 \u062E\u0637 \u062D\u0643\u064A\u0645",
        "drawer.story": "\u0634\u063A\u0651\u0644 \u0627\u0644\u0639\u0631\u0636",
        "drawer.role": "\u0628\u062F\u0651\u0644 \u0627\u0644\u062F\u0648\u0631",
        "drawer.close": "\u0625\u063A\u0644\u0627\u0642",
        "app.switchShort": "EN",
        "nav.sections": "\u0627\u0644\u0623\u0642\u0633\u0627\u0645",
        "nav.menu": "\u0627\u0644\u0642\u0627\u0626\u0645\u0629",
        "nav.pages": "\u0635\u0641\u062D\u0627\u062A \u0627\u0644\u0642\u0633\u0645",
        "feed.ok": "\u062E\u0637 \u062D\u0643\u064A\u0645 \u064A\u0639\u0645\u0644",
        "feed.cut": "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639",
        "foot.note": "\u0645\u062D\u0627\u0643\u0627\u0629 \xB7 \u0643\u0644 \u0631\u0642\u0645 \u0645\u0646 \u0645\u062D\u0631\u0643 \u062A\u0628\u064A\u0627\u0646. \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 = \u062D\u0635\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u0644\u064A \u0628\u062A\u062D\u062A\u0627\u062C \u0623\u0633\u0631\u0651\u0629 \u0623\u0643\u062B\u0631 \u0645\u0645\u0627 \u064A\u063A\u0637\u064A\u0647 \u0627\u0644\u062C\u062F\u0648\u0644.",
        "transport.local": "HL7 \xB7 MLLP {endpoint}",
        "transport.cloud": "HL7 \xB7 \u0645\u062D\u0627\u0643\u0627\u0629",
        "compute.ms": "{n} \u0645\u0633\u062A\u0642\u0628\u0644 \u062E\u0644\u0627\u0644 {ms} ms",
        "compute.plain": "{n} \u0645\u0633\u062A\u0642\u0628\u0644",
        where: "{unit} \xB7 {clock}",
        "role.menu": "\u0627\u0644\u062D\u0633\u0627\u0628",
        "state.loading": "\u064A\u062D\u0645\u0651\u0644\u2026",
        "state.error": "\u062A\u0639\u0630\u0651\u0631 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062E\u0627\u062F\u0645 \u062A\u0628\u064A\u0627\u0646.",
        "state.lost": "\u0627\u0646\u0642\u0637\u0639 \u0627\u0644\u0627\u062A\u0635\u0627\u0644 \u0628\u062E\u0627\u062F\u0645 \u062A\u0628\u064A\u0627\u0646. \u062A\u0623\u0643\u062F \u0623\u0646\u0647 \u064A\u0639\u0645\u0644.",
        "state.empty": "\u0644\u0627 \u0634\u064A\u0621 \u0647\u0646\u0627 \u0628\u0639\u062F.",
        "stop.title": "\u0628\u0644\u0627 \u0628\u064A\u0627\u0646\u0627\u062A\u060C \u0628\u0644\u0627 \u062A\u0648\u0642\u0639",
        "stop.hidden": "\u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0645\u062E\u0641\u064A\u0629 \u062D\u062A\u0649 \u064A\u0639\u0648\u062F \u062E\u0637 \u062D\u0643\u064A\u0645.",
        "denied.page": "\u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629 \u0644\u064A\u0633\u062A \u0636\u0645\u0646 \u062F\u0648\u0631\u0643.",
        "n.nurses|zero": "0 \u0645\u0645\u0631\u0636",
        "n.nurses|one": "\u0645\u0645\u0631\u0636 \u0648\u0627\u062D\u062F",
        "n.nurses|two": "\u0645\u0645\u0631\u0636\u064E\u064A\u0646",
        "n.nurses|few": "{n} \u0645\u0645\u0631\u0636\u064A\u0646",
        "n.nurses|many": "{n} \u0645\u0645\u0631\u0636\u064B\u0627",
        "n.nurses|other": "{n} \u0645\u0645\u0631\u0636",
        "n.beds|zero": "0 \u0633\u0631\u064A\u0631",
        "n.beds|one": "\u0633\u0631\u064A\u0631 \u0648\u0627\u062D\u062F",
        "n.beds|two": "\u0633\u0631\u064A\u0631\u064A\u0646",
        "n.beds|few": "{n} \u0623\u0633\u0631\u0651\u0629",
        "n.beds|many": "{n} \u0633\u0631\u064A\u0631\u064B\u0627",
        "n.beds|other": "{n} \u0633\u0631\u064A\u0631",
        "n.injured|zero": "\u0644\u0627 \u0645\u0635\u0627\u0628\u064A\u0646",
        "n.injured|one": "\u0645\u0635\u0627\u0628 \u0648\u0627\u062D\u062F",
        "n.injured|two": "\u0645\u0635\u0627\u0628\u0627\u0646",
        "n.injured|few": "{n} \u0645\u0635\u0627\u0628\u064A\u0646",
        "n.injured|many": "{n} \u0645\u0635\u0627\u0628\u064B\u0627",
        "n.injured|other": "{n} \u0645\u0635\u0627\u0628",
        "n.min|one": "\u062F\u0642\u064A\u0642\u0629 \u0648\u0627\u062D\u062F\u0629",
        "n.min|two": "\u062F\u0642\u064A\u0642\u062A\u064A\u0646",
        "n.min|few": "{n} \u062F\u0642\u0627\u0626\u0642",
        "n.min|many": "{n} \u062F\u0642\u064A\u0642\u0629",
        "n.min|other": "{n} \u062F\u0642\u064A\u0642\u0629",
        "n.msgs|one": "\u0631\u0633\u0627\u0644\u0629 HL7 \u0648\u0627\u062D\u062F\u0629",
        "n.msgs|two": "\u0631\u0633\u0627\u0644\u062A\u0627 HL7",
        "n.msgs|few": "{n} \u0631\u0633\u0627\u0626\u0644 HL7",
        "n.msgs|many": "{n} \u0631\u0633\u0627\u0644\u0629 HL7",
        "n.msgs|other": "{n} \u0631\u0633\u0627\u0644\u0629 HL7",
        "ord.1": "\u0623\u0648\u0644",
        "ord.2": "\u062B\u0627\u0646\u064D",
        "ord.3": "\u062B\u0627\u0644\u062B",
        "ord.4": "\u0631\u0627\u0628\u0639",
        "ord.5": "\u062E\u0627\u0645\u0633",
        "ord.6": "\u0633\u0627\u062F\u0633",
        "ord.7": "\u0633\u0627\u0628\u0639",
        "ord.8": "\u062B\u0627\u0645\u0646",
        "ord.9": "\u062A\u0627\u0633\u0639",
        "ord.10": "\u0639\u0627\u0634\u0631",
        "ord.11": "\u062D\u0627\u062F\u064A \u0639\u0634\u0631",
        "ord.12": "\u062B\u0627\u0646\u064A \u0639\u0634\u0631",
        "ord.13": "\u062B\u0627\u0644\u062B \u0639\u0634\u0631",
        "ord.14": "\u0631\u0627\u0628\u0639 \u0639\u0634\u0631",
        "ord.15": "\u062E\u0627\u0645\u0633 \u0639\u0634\u0631",
        "ord.16": "\u0633\u0627\u062F\u0633 \u0639\u0634\u0631",
        "ord.17": "\u0633\u0627\u0628\u0639 \u0639\u0634\u0631",
        "ord.18": "\u062B\u0627\u0645\u0646 \u0639\u0634\u0631",
        "ord.19": "\u062A\u0627\u0633\u0639 \u0639\u0634\u0631",
        "ord.20": "\u0639\u0634\u0631\u0648\u0646",
        "ord.21": "\u062D\u0627\u062F\u064A \u0648\u0627\u0644\u0639\u0634\u0631\u0648\u0646",
        "tri.red": "\u0623\u062D\u0645\u0631",
        "tri.yellow": "\u0623\u0635\u0641\u0631",
        "tri.green": "\u0623\u062E\u0636\u0631",
        "cause.FIRE": "\u062D\u0631\u064A\u0642",
        "cause.RTA": "\u062D\u0627\u062F\u062B \u0633\u064A\u0631",
        "cause.COLLAPSE": "\u0627\u0646\u0647\u064A\u0627\u0631 \u0645\u0628\u0646\u0649",
        "cause.HAZMAT": "\u062A\u0633\u0631\u0651\u0628 \u063A\u0627\u0632",
        "cause.OTHER": "\u063A\u064A\u0631 \u0630\u0644\u0643",
        "change.call": "\u0646\u062F\u0627\u0621 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A",
        "change.orlist": "\u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u063A\u062F",
        "change.census": "\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644",
        "change.nurse": "\u0645\u0648\u0627\u0641\u0642\u0629 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "change.transfer": "\u0627\u0644\u0646\u0642\u0644",
        "change.settings": "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
        "change.arrivals": "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0648\u0635\u0648\u0644",
        "change.cancellations": "\u062A\u0633\u062C\u064A\u0644 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "status.ok": "\u0627\u0644\u0639\u062F\u062F \u064A\u0643\u0641\u064A",
        "strip.idle": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \xB7 \u0622\u062E\u0631 \u062D\u0633\u0627\u0628 \u0627\u0644\u0633\u0627\u0639\u0629 {time} \xB7 {n} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629",
        "strip.sending": "\u0646\u062F\u0627\u0621 \u0644\u0627\u0633\u0644\u0643\u064A \u064A\u0635\u0644 \u0645\u0646 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A\u2026 \u062A\u0628\u064A\u0627\u0646 \u0628\u064A\u0627\u062E\u062F \u0645\u0646\u0647 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0628\u0633",
        "strip.call": "\u0646\u062F\u0627\u0621 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A {id} \xB7 {cause} \xB7 {injured}",
        "strip.eta": "\u0627\u0644\u0648\u0635\u0648\u0644 \u062E\u0644\u0627\u0644 {min}",
        "strip.hl7": "\u0648\u0635\u0644\u062A \u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637 \xB7 {msgs} \u0645\u0642\u0628\u0648\u0644\u0629",
        "tonight.when": "\u0627\u0644\u0644\u064A\u0644\u0629 \xB7 {weekday} {date} \xB7 \u0645\u0646 {start} \u062D\u062A\u0649 {end}",
        "tonight.q": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0644\u0651\u0627 \u064A\u0643\u0641\u064A {nurses} \u0627\u0644\u0644\u064A\u0644\u0629",
        "tonight.nights|zero": "\u0641\u064A \u0648\u0644\u0627 \u0644\u064A\u0644\u0629 \u0645\u0646 {total} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629 \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0623\u0643\u062B\u0631 \u0645\u0646 {beds}.",
        "tonight.nights|one": "\u0641\u064A \u0644\u064A\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0645\u0646 {total} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629\u060C \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0623\u0643\u062B\u0631 \u0645\u0646 {beds}.",
        "tonight.nights|two": "\u0641\u064A \u0644\u064A\u0644\u062A\u064A\u0646 \u0645\u0646 {total} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629\u060C \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0623\u0643\u062B\u0631 \u0645\u0646 {beds}.",
        "tonight.nights|few": "\u0641\u064A {*n} \u0644\u064A\u0627\u0644\u064D \u0645\u0646 {total} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629\u060C \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0623\u0643\u062B\u0631 \u0645\u0646 {beds}.",
        "tonight.nights|many": "\u0641\u064A {*n} \u0644\u064A\u0644\u0629 \u0645\u0646 {total} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629\u060C \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0623\u0643\u062B\u0631 \u0645\u0646 {beds}.",
        "tonight.nights|other": "\u0641\u064A {*n} \u0644\u064A\u0644\u0629 \u0645\u0646 {total} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629\u060C \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0623\u0643\u062B\u0631 \u0645\u0646 {beds}.",
        "tonight.was": "\u0643\u0627\u0646\u062A {pct} \u0642\u0628\u0644 {change}",
        "tonight.alerted": "\u0623\u064F\u0628\u0644\u063A\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0627\u0644\u0633\u0627\u0639\u0629 {time}",
        "tonight.need|one": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}: {*need} \u0645\u0645\u0631\u0636 \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 {*roster}",
        "tonight.need|two": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}: {*need} \u0645\u0645\u0631\u0636\u064E\u064A\u0646 \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 {*roster}",
        "tonight.need|few": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}: {*need} \u0645\u0645\u0631\u0636\u064A\u0646 \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 {*roster}",
        "tonight.need|many": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}: {*need} \u0645\u0645\u0631\u0636\u064B\u0627 \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 {*roster}",
        "tonight.need|other": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}: {*need} \u0645\u0645\u0631\u0636 \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 {*roster}",
        "tonight.decide.short": "\u0645\u0645\u0631\u0636 {ord} \u064A\u0646\u0632\u0651\u0644 \u0627\u0644\u0627\u062D\u062A\u0645\u0627\u0644 \u0645\u0646 {*a} \u0625\u0644\u0649 {*b}.",
        "tonight.decide.ok": "\u0627\u0644\u062C\u062F\u0648\u0644 \u0627\u0644\u062D\u0627\u0644\u064A \u0628\u064A\u063A\u0637\u064A {*c} \u0645\u0646 \u0627\u0644\u0644\u064A\u0627\u0644\u064A \u0627\u0644\u0645\u062D\u062A\u0645\u0644\u0629. \u0645\u0639 \u0645\u0645\u0631\u0636 {ord}: {*c1}.",
        "tonight.decide.pending": "\u0637\u064F\u0644\u0628 \u0645\u0645\u0631\u0636 {ord} ({id})\u060C \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0631\u0627\u0631 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636. \u0645\u0639\u0647 \u064A\u0646\u0632\u0644 \u0627\u0644\u0627\u062D\u062A\u0645\u0627\u0644 \u0625\u0644\u0649 {*b}.",
        "tonight.approved": "\u0648\u0627\u0641\u0642\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0639\u0644\u0649 {id}: {nurses} \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 \u0627\u0644\u0644\u064A\u0644\u0629.",
        "tonight.ask": "\u0627\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627 \u0644\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tonight.asked": "\u0627\u0644\u0637\u0644\u0628 \u0645\u064F\u0631\u0633\u064E\u0644",
        "tonight.open72": "\u0627\u0641\u062A\u062D \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629",
        "dist.title": "{n} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629",
        "dist.sub": "\u0643\u0645 \u0633\u0631\u064A\u0631\u064B\u0627 \u0633\u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0644\u064A\u0644\u0629\u061F \u0643\u0644 \u0639\u0645\u0648\u062F \u0647\u0648 \u0639\u062F\u062F \u0627\u0644\u0644\u064A\u0627\u0644\u064A \u0627\u0644\u0644\u064A \u0628\u062A\u062D\u062A\u0627\u062C \u0647\u0627\u0644\u0639\u062F\u062F \u0645\u0646 \u0627\u0644\u0623\u0633\u0631\u0651\u0629.",
        "dist.before": "\u0642\u0628\u0644 {change}",
        "dist.enough": "\u062A\u0643\u0641\u064A {nurses}",
        "dist.short": "\u0644\u0627 \u062A\u0643\u0641\u064A",
        "dist.staff": "{beds} \xB7 \u0645\u0627 \u064A\u063A\u0637\u064A\u0647 {nurses}",
        "dist.plus1": "{n} \xB7 \u0645\u0639 \u0645\u0645\u0631\u0636 {ord}",
        "dist.tail|zero": "\u0648\u0644\u0627 \u0644\u064A\u0644\u0629 \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 {nurses}",
        "dist.tail|one": "\u0644\u064A\u0644\u0629 \u0648\u0627\u062D\u062F\u0629 \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 {nurses}",
        "dist.tail|two": "\u0644\u064A\u0644\u062A\u0627\u0646 \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0645\u0627 {nurses}",
        "dist.tail|few": "{n} \u0644\u064A\u0627\u0644\u064D \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 {nurses}",
        "dist.tail|many": "{n} \u0644\u064A\u0644\u0629 \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 {nurses}",
        "dist.tail|other": "{n} \u0644\u064A\u0644\u0629 \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 {nurses}",
        "dist.cap": "\u0623\u0633\u0631\u0651\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629\u060C \u0645\u0646 \u0643\u0644 {n} \u0644\u064A\u0644\u0629 \u0645\u062D\u0627\u0643\u0627\u0629",
        "dist.capShift": "\u0623\u0633\u0631\u0651\u0629 \u0645\u0637\u0644\u0648\u0628\u0629 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0645\u0646 \u0643\u0644 {n} \u0645\u0633\u062A\u0642\u0628\u0644",
        "h72.title": "\u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "h72.sub": "\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u062D\u062A\u0645\u0644 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0648\u062E\u0637 {level} \u0627\u0644\u0644\u064A \u0628\u0646\u062E\u0637\u0637 \u0639\u0644\u064A\u0647\u060C \u064824 \u0645\u0633\u0627\u0631\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u0645\u062D\u0633\u0648\u0628\u0629.",
        "h72.band": "\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u0639\u0642\u0648\u0644 P10\u2013P90",
        "h72.prev": "{level} \u0642\u0628\u0644 {change}",
        "h72.staff": "\u0645\u0627 \u064A\u063A\u0637\u064A\u0647 \u0627\u0644\u062C\u062F\u0648\u0644",
        "h72.cap": "\u0627\u0644\u0633\u0639\u0629 {n}",
        "h72.paths": "24 \u0645\u0633\u062A\u0642\u0628\u0644\u064B\u0627",
        "h72.now": "\u0627\u0644\u0622\u0646 {time}",
        "h72.tick": "+{h} \u0633",
        "h72.need": "\u0627\u0644\u062D\u0627\u062C\u0629 {*need} \xB7 \u0627\u0644\u062C\u062F\u0648\u0644 {*roster}",
        "h72.tonight": "\u0627\u0644\u0644\u064A\u0644\u0629 {start}",
        "h72.when": "{weekday} {start}",
        "h72.scrub": "\u0627\u062E\u062A\u0631 \u0645\u0646\u0627\u0648\u0628\u0629: \u0627\u0633\u062D\u0628 \u0623\u0648 \u0627\u0633\u062A\u0639\u0645\u0644 \u0627\u0644\u0623\u0633\u0647\u0645",
        "h72.side.odds": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "h72.side.need": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}",
        "h72.side.roster": "\u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644",
        "h72.side.range": "\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u0639\u0642\u0648\u0644",
        "h72.side.free": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0644\u0651\u0627 \u064A\u0628\u0642\u0649 \u0633\u0631\u064A\u0631 \u0644\u0647 \u0645\u0645\u0631\u0636",
        "h72.range": "{range} \u0633\u0631\u064A\u0631\u064B\u0627",
        "h72.aria": "\u0645\u0631\u0648\u062D\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0644\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "role.ems.short": "\u0627\u0644\u0625\u0633\u0639\u0627\u0641",
        "role.icu.short": "\u0645\u0634\u0631\u0641/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "role.nursing.short": "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "role.beds.short": "\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u0623\u0633\u0631\u0651\u0629",
        "role.admin.short": "\u0623\u062F\u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "role.super.short": "\u0633\u0648\u0628\u0631 \u0623\u062F\u0645\u0646",
        "role.icu.ini": "\u062A",
        "fan.y": "\u0623\u0633\u0631\u0651\u0629",
        "drawer.session": "\u0627\u0644\u062C\u0644\u0633\u0629",
        "drawer.feed": "\u062E\u0637 \u062D\u0643\u064A\u0645",
        "drawer.storyH": "\u0627\u0644\u0639\u0631\u0636",
        "drawer.resetDone": "\u0631\u062C\u0639\u062A \u0627\u0644\u062C\u0644\u0633\u0629 \u0644\u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0639\u0631\u0636.",
        "toast.requested": "\u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u0637\u0644\u0628 {id} \u0625\u0644\u0649 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636.",
        "tab.viewOnly": "\u0644\u0644\u0627\u0637\u0651\u0644\u0627\u0639",
        "ems.lib": "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0646\u062F\u0627\u0621\u0627\u062A \xB7 4 \u0646\u062F\u0627\u0621\u0627\u062A \u0628\u0644\u063A\u062A\u064A\u0646",
        "ems.call": "\u0646\u062F\u0627\u0621 {n} \xB7 {cause}",
        "ems.stage": "\u0646\u062F\u0627\u0621 \u0627\u0644\u0639\u0631\u0636",
        "ems.langAr": "\u0639\u0631\u0628\u064A",
        "ems.langEn": "\u0625\u0646\u062C\u0644\u064A\u0632\u064A",
        "ems.side": "\u0639\u0646\u062F \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A",
        "ems.sideSub": "\u0627\u0644\u0635\u0648\u062A \u0648\u0627\u0644\u0646\u0635 \u064A\u0628\u0642\u064A\u0627\u0646 \u0647\u0646\u0627\u060C \u0639\u0644\u0649 \u062C\u0647\u0627\u0632 \u0627\u0644\u0625\u0633\u0639\u0627\u0641.",
        "ems.play": "\u0634\u063A\u0651\u0644 \u0627\u0644\u0646\u062F\u0627\u0621",
        "ems.playing": "\u0639\u0644\u0649 \u0627\u0644\u0647\u0648\u0627\u0621\u2026",
        "ems.again": "\u0623\u0639\u062F \u0627\u0644\u0646\u062F\u0627\u0621",
        "ems.desk": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649: {text}",
        "ems.fields": "\u0627\u0644\u0633\u0628\u0628 \xB7 \u0627\u0644\u0639\u062F\u062F \xB7 \u0627\u0644\u0641\u0631\u0632 \xB7 \u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644",
        "ems.gate": "\u064A\u0637\u0644\u0639: \u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637",
        "ems.gateNote": "\u0644\u0627 \u0623\u0633\u0645\u0627\u0621\u060C \u0644\u0627 \u0646\u0635\u060C \u0644\u0627 \u0635\u0648\u062A.",
        "ems.out": "\u064A\u0635\u0644 \u0625\u0644\u0649 \u062A\u0628\u064A\u0627\u0646",
        "ems.outSub": "\u0633\u062A \u0631\u0633\u0627\u0626\u0644 HL7\u060C \u0631\u0633\u0627\u0644\u0629 \u0644\u0643\u0644 \u0645\u0635\u0627\u0628\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "ems.wait": "\u0634\u063A\u0651\u0644 \u0627\u0644\u0646\u062F\u0627\u0621\u060C \u0641\u064A\u064F\u0633\u062A\u062E\u0631\u062C \u0645\u0646\u0647 \u0627\u0644\u0633\u0628\u0628 \u0648\u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0648\u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644.",
        "ems.chip": "{cause} \xB7 {injured} \xB7 {red} \u0623\u062D\u0645\u0631 \xB7 {yellow} \u0623\u0635\u0641\u0631 \xB7 {green} \u0623\u062E\u0636\u0631 \xB7 \u062E\u0644\u0627\u0644 {eta}",
        "ems.confirm": "\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644",
        "ems.send": "\u0623\u0631\u0633\u0644 \u0627\u0644\u0623\u0639\u062F\u0627\u062F",
        "ems.sending": "\u064A\u064F\u0631\u0633\u0644\u2026",
        "ems.sent": "\u0648\u0635\u0644\u062A \u0627\u0644\u0623\u0639\u062F\u0627\u062F: {n} \u0645\u0642\u0628\u0648\u0644\u0629 (AA). \u0644\u0627 \u0627\u0633\u0645 \u0648\u0644\u0627 \u0646\u0635 \u062E\u0631\u062C \u0645\u0646 \u0647\u0646\u0627.",
        "ems.refused": "\u0631\u064F\u0641\u0636: {reason}",
        "ems.row": "\u0631\u0633\u0627\u0644\u0629 {i} \u0645\u0646 {total}",
        "ems.waiting": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0625\u0631\u0633\u0627\u0644",
        "ems.voices": "\u0627\u0644\u0623\u0635\u0648\u0627\u062A \u0645\u0648\u0644\u0651\u062F\u0629 \u0628\u0627\u0644\u0630\u0643\u0627\u0621 \u0627\u0644\u0627\u0635\u0637\u0646\u0627\u0639\u064A (Gemini \u0628\u0627\u0644\u0639\u0631\u0628\u064A\u060C Piper \u0628\u0627\u0644\u0625\u0646\u062C\u0644\u064A\u0632\u064A)\u060C \u0648\u0627\u0644\u0646\u062F\u0627\u0621\u0627\u062A \u0645\u062D\u0627\u0643\u0627\u0629.",
        "risk.heat": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0641\u064A \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "risk.heatSub": "\u0643\u0644 \u062E\u0627\u0646\u0629: \u062D\u0635\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A (\u0645\u0646 2,000) \u0627\u0644\u062A\u064A \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 \u0627\u0644\u062C\u062F\u0648\u0644. \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0627\u0644\u0623\u062E\u0631\u0649 \u062A\u064F\u0636\u0627\u0641 \u0635\u0641\u0648\u0641\u064B\u0627.",
        "risk.unit": "\u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629",
        "risk.now1": "\u0627\u0644\u0644\u064A\u0644\u0629",
        "risk.now1v": "{pct} \xB7 \u0627\u0644\u062D\u0627\u062C\u0629 {need} \xB7 \u0627\u0644\u062C\u062F\u0648\u0644 {roster}",
        "risk.now2": "\u0642\u0631\u0627\u0631\u0627\u062A \u062A\u0646\u062A\u0638\u0631\u0643",
        "risk.now2v|zero": "\u0644\u0627 \u0634\u064A\u0621 \u064A\u0646\u062A\u0638\u0631",
        "risk.now2v|one": "\u0637\u0644\u0628 \u0648\u0627\u062D\u062F",
        "risk.now2v|two": "\u0637\u0644\u0628\u0627\u0646",
        "risk.now2v|few": "{n} \u0637\u0644\u0628\u0627\u062A",
        "risk.now2v|many": "{n} \u0637\u0644\u0628\u064B\u0627",
        "risk.now2v|other": "{n} \u0637\u0644\u0628",
        "risk.now3": "\u0622\u062E\u0631 \u0625\u0634\u0627\u0631\u0629",
        "risk.now3v": "{id} \xB7 {cause} \xB7 {injured}",
        "risk.none": "\u0644\u0627 \u0625\u0634\u0627\u0631\u0627\u062A \u0628\u0639\u062F",
        "req.title": "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646",
        "req.line": "{id} \xB7 {shift} \xB7 \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A",
        "req.effect": "\u0627\u0644\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0622\u0646 {a}\u060C \u0648\u0645\u0639 \u0627\u0644\u0645\u0645\u0631\u0636 {b}",
        "req.approve": "\u0645\u0648\u0627\u0641\u0642\u0629",
        "req.decline": "\u0631\u0641\u0636",
        "req.pending": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0642\u0631\u0627\u0631",
        "req.approved": "\u062A\u0645\u062A \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629",
        "req.declined": "\u0645\u0631\u0641\u0648\u0636",
        "req.none": "\u0644\u0627 \u0637\u0644\u0628\u0627\u062A. \u064A\u0637\u0644\u0628 \u0645\u0634\u0631\u0641/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0645\u0645\u0631\u0636\u064B\u0627 \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u0644\u064A\u0644\u0629.",
        "req.done": "{id}: {status}",
        "al.title": "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A",
        "al.line": "{shift} \xB7 {pct} (\u0627\u0644\u0639\u062A\u0628\u0629 {th})",
        "al.warn": "\u062A\u0646\u0628\u064A\u0647",
        "al.urgent": "\u0639\u0627\u062C\u0644",
        "al.ack": "\u062A\u0645 \u0627\u0644\u0627\u0637\u0644\u0627\u0639",
        "al.acked": "\u0627\u0637\u064F\u0651\u0644\u0639 \u0639\u0644\u064A\u0647",
        "al.when": "\u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u0633\u0627\u0639\u0629 {t} \u0625\u0644\u0649 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \xB7 \u0627\u0644\u0633\u0628\u0628 {cause}",
        "al.none": "\u0644\u0627 \u062A\u0646\u0628\u064A\u0647\u0627\u062A: \u0644\u0627 \u0645\u0646\u0627\u0648\u0628\u0629 \u062E\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629 \u0628\u0644\u063A\u062A \u0627\u0644\u0639\u062A\u0628\u0629.",
        "why.pick": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "why.up": "{item} \u0632\u0627\u062F \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 {when} {n} \u0646\u0642\u0637\u0629.",
        "why.down": "{item} \u062E\u0641\u0651\u0636 \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 {when} {n} \u0646\u0642\u0637\u0629.",
        "why.flat": "\u0644\u0627 \u0625\u0634\u0627\u0631\u0629 \u062D\u0631\u0651\u0643\u062A {when} \u0628\u0639\u062F: \u0627\u0644\u0631\u0642\u0645 \u0647\u0648 \u062E\u0637 \u0627\u0644\u0623\u0633\u0627\u0633.",
        "why.whenTonight": "\u0627\u0644\u0644\u064A\u0644\u0629",
        "why.when": "\u0641\u064A \u0645\u0646\u0627\u0648\u0628\u0629 {when}",
        "why.points": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635\u060C \u0628\u0627\u0644\u0646\u0642\u0627\u0637",
        "why.beds": "\u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level}",
        "why.base": "\u062E\u0637 \u0627\u0644\u0623\u0633\u0627\u0633 (\u0628\u0644\u0627 \u0625\u0634\u0627\u0631\u0627\u062A)",
        "why.inter": "\u062A\u0641\u0627\u0639\u0644",
        "why.total": "\u0627\u0644\u0622\u0646",
        "why.signal": "\u0625\u0634\u0627\u0631\u0629",
        "why.decision": "\u0642\u0631\u0627\u0631",
        "why.item.call": "\u0646\u062F\u0627\u0621 {cause} {id} \xB7 {injured}",
        "why.item.nurse": "\u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A {id}",
        "why.cause.FIRE": "\u0627\u0644\u062D\u0631\u064A\u0642",
        "why.lead.call": "\u0646\u062F\u0627\u0621 {cause}",
        "net.title": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636\u060C \u0645\u062A\u0648\u0642\u0639\u0629 \u0627\u0644\u0641\u0631\u0627\u063A",
        "net.sub": "\u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649: \u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u0639\u0642\u0648\u0644 \u0644\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0641\u0627\u0631\u063A\u0629 (P10\u2013P80) \u0648\u062E\u0637 P50\u060C \u0627\u0644\u0622\u0646 \u0648\u0628\u0639\u062F 24 \u064848 \u064872 \u0633\u0627\u0639\u0629.",
        "net.far": "{min} \u062F\u0642\u064A\u0642\u0629",
        "net.here": "\u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629",
        "net.noFree": "\u0644\u0627 \u0633\u0631\u064A\u0631: {p}",
        "net.free": "\u0641\u0627\u0631\u063A (P50): {n}",
        "net.sugg": "\u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644",
        "net.suggLine": "{n} \u0625\u0644\u0649 {to} \xB7 {min} \u062F\u0642\u064A\u0642\u0629",
        "net.approve": "\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0627\u0644\u0646\u0642\u0644",
        "net.decline": "\u0627\u0631\u0641\u0636",
        "net.noSugg": "\u0644\u0627 \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0627\u0644\u0622\u0646: \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0644\u0627 \u062A\u062D\u062A\u0627\u062C \u0633\u0631\u064A\u0631\u064B\u0627 \u0645\u0646 \u063A\u064A\u0631\u0647\u0627.",
        "net.rule": "\u0644\u0627 \u0646\u0642\u0644 \u0628\u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629. \u0643\u0644 \u0642\u0631\u0627\u0631 \u064A\u064F\u0633\u062C\u0651\u0644.",
        "net.ems": "\u062A\u0648\u062C\u064A\u0647 \u0627\u0644\u0625\u0633\u0639\u0627\u0641 \u0642\u0628\u0644 \u0645\u0627 \u064A\u0637\u0644\u0639 \u0645\u0646 \u0627\u0644\u0645\u0648\u0642\u0639: \u0647\u062F\u0641 \u064A\u062D\u062A\u0627\u062C \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A\u060C \u063A\u064A\u0631 \u0645\u0628\u0646\u064A.",
        "net.legend": "\u0627\u0644\u0645\u062F\u0649 P10\u2013P80 \xB7 \u062E\u0637 P50 \xB7 \u0627\u0644\u0635\u0641\u0631 = \u0644\u0627 \u0633\u0631\u064A\u0631",
        "n.patients|one": "\u0645\u0631\u064A\u0636 \u0648\u0627\u062D\u062F",
        "n.patients|two": "\u0645\u0631\u064A\u0636\u0627\u0646",
        "n.patients|few": "{n} \u0645\u0631\u0636\u0649",
        "n.patients|many": "{n} \u0645\u0631\u064A\u0636\u064B\u0627",
        "n.patients|other": "{n} \u0645\u0631\u064A\u0636",
        "tr.none": "\u0644\u0627 \u0646\u0642\u0644\u0627\u062A \u0628\u0639\u062F.",
        "tr.line": "{id} \xB7 {n} \u0625\u0644\u0649 {to} \xB7 {min} \u062F\u0642\u064A\u0642\u0629",
        "tr.approved": "\u062A\u0645\u062A \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629",
        "tr.declined": "\u0645\u0631\u0641\u0648\u0636",
        "story.c1": "\u062A\u0628\u064A\u0627\u0646 \u064A\u062C\u0627\u0648\u0628 \u0643\u0644 \u0644\u064A\u0644\u0629 \u0639\u0644\u0649 \u0633\u0624\u0627\u0644 \u0648\u0627\u062D\u062F: \u0647\u0644 \u064A\u0643\u0641\u064A \u0639\u062F\u062F \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646\u061F",
        "story.c2": "\u0627\u0644\u062C\u0648\u0627\u0628 \u0641\u0648\u0642 \u0628\u062C\u0645\u0644\u0629 \u0648\u062D\u062F\u0629\u060C \u0648\u062A\u062D\u062A\u0647 \u0627\u0644\u0633\u0628\u0628",
        "story.c3": "\u062A\u0628\u064A\u0627\u0646 \u062C\u0631\u0651\u0628 \u0627\u0644\u0644\u064A\u0644\u0629 \u0645\u0631\u0651\u0627\u062A \u0643\u062B\u064A\u0631\u0629 \u0642\u0628\u0644 \u0645\u0627 \u064A\u062C\u0627\u0648\u0628: \u0627\u062D\u062A\u0645\u0627\u0644\u0627\u062A\u060C \u0645\u0634 \u0623\u0631\u0642\u0627\u0645 \u0645\u062E\u0632\u0648\u0646",
        "story.c3b": "\u062A\u0628\u064A\u0627\u0646 \u062C\u0631\u0651\u0628 \u0627\u0644\u0644\u064A\u0644\u0629 2,000 \u0645\u0631\u0651\u0629 \u0642\u0628\u0644 \u0645\u0627 \u064A\u062C\u0627\u0648\u0628",
        "story.c4": "\u0648\u0635\u0644 \u0646\u062F\u0627\u0621 \u0625\u0633\u0639\u0627\u0641 \u0628\u0627\u0644\u0631\u0627\u062F\u064A\u0648",
        "story.c5": "\u064A\u0637\u0644\u0639 \u0645\u0646\u0647 \u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637\u060C \u0628\u062F\u0648\u0646 \u0623\u0633\u0645\u0627\u0621. \u0627\u0644\u0645\u0633\u0639\u0641 \u064A\u062A\u0623\u0643\u062F \u0648\u064A\u0631\u0633\u0644",
        "story.c6": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0633\u062A\u0644\u0645 \u0627\u0644\u0646\u062F\u0627\u0621\u060C \u0648\u062C\u0648\u0627\u0628 \u0627\u0644\u0644\u064A\u0644\u0629 \u062A\u063A\u064A\u0651\u0631",
        "story.c7": "\u0648\u0647\u0630\u0627 \u0627\u0644\u0633\u0628\u0628\u060C \u0628\u062C\u0645\u0644\u0629 \u0648\u062D\u062F\u0629",
        "story.c8": "\u0625\u062C\u0631\u0627\u0621 \u0648\u0627\u062D\u062F: \u0627\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627 \u0625\u0636\u0627\u0641\u064A\u064B\u0627",
        "story.c9": "\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0642\u0631\u064A\u0628\u0629 \u0639\u0644\u0649 \u062E\u0631\u064A\u0637\u0629 \u0639\u0645\u0651\u0627\u0646: \u0648\u064A\u0646 \u0623\u0642\u0631\u0628 \u0633\u0631\u064A\u0631 \u0641\u0627\u0636\u064A",
        "story.c10": "\u0625\u0630\u0627 \u0627\u0646\u0642\u0637\u0639\u062A \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A\u060C \u062A\u0628\u064A\u0627\u0646 \u064A\u0648\u0642\u0641 \u0627\u0644\u062A\u0648\u0642\u0639 \u0648\u064A\u0642\u0648\u0644 \u0644\u064A\u0634",
        "story.c11": "\u0627\u0644\u0625\u0634\u0631\u0627\u0641 \u064A\u0648\u0627\u0641\u0642\u060C \u064A\u0639\u064A\u0651\u0646 \u0645\u0645\u0631\u0636\u060C \u0648\u064A\u0624\u0643\u062F",
        "story.c12": "\u0631\u062C\u0639\u0646\u0627 \u0644\u0644\u0651\u064A\u0644\u0629: \u0627\u0644\u062C\u0648\u0627\u0628 \u0635\u0627\u0631 \u064A\u062D\u0633\u0628 \u0627\u0644\u0645\u0645\u0631\u0636 \u0627\u0644\u0645\u0639\u062A\u0645\u062F",
        "story.c13": "\u0648\u0644\u0627 \u0646\u0642\u0644 \u0628\u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629 \u0634\u062E\u0635",
        "story.c14": "\u0631\u062C\u0639\u062A \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A\u060C \u0648\u0631\u062C\u0639 \u0627\u0644\u062A\u0648\u0642\u0639",
        "story.end": "\u0647\u0644 \u064A\u0643\u0641\u064A \u0639\u062F\u062F \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 \u0627\u0644\u0644\u064A\u0644\u0629\u061F \u062A\u0628\u064A\u0627\u0646 \u0628\u064A\u062C\u0627\u0648\u0628 \u0642\u0628\u0644 \u0645\u0627 \u062A\u0628\u062F\u0623 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "story.note": "\u0645\u062D\u0627\u0643\u0627\u0629: \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u0631\u0636\u0649 \u0648\u0647\u0645\u064A\u0648\u0646 \xB7 \u0627\u0644\u0623\u0635\u0648\u0627\u062A \u0645\u0648\u0644\u0651\u062F\u0629",
        "story.pause": "\u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A",
        "story.resume": "\u062A\u0627\u0628\u0639",
        "story.skip": "\u0627\u0644\u062A\u0627\u0644\u064A",
        "story.exit": "\u062E\u0631\u0648\u062C",
        "wi.label": "\u062A\u062C\u0631\u0628\u0629 \u0641\u0642\u0637\u060C \u0645\u0627 \u0628\u062A\u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u062E\u0637\u0629",
        "wi.call": "\u0623\u0636\u0641 \u0646\u062F\u0627\u0621\u064B",
        "wi.noCall": "\u0628\u0644\u0627 \u0646\u062F\u0627\u0621",
        "wi.nurse": "\u0645\u0645\u0631\u0636 \u0639\u0644\u0649 \u0645\u0646\u0627\u0648\u0628\u0629",
        "wi.minus": "\u063A\u0627\u0626\u0628 \u22121",
        "wi.zero": "\u0628\u0644\u0627 \u062A\u063A\u064A\u064A\u0631",
        "wi.plus": "\u0625\u0636\u0627\u0641\u064A +1",
        "wi.census": "\u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0627\u0644\u0622\u0646",
        "wi.out": "\u0627\u0644\u062E\u0637\u0631 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629: \u0627\u0644\u0622\u0646 \u0645\u0642\u0627\u0628\u0644 \u0627\u0644\u062A\u062C\u0631\u0628\u0629",
        "wi.now": "\u0627\u0644\u0622\u0646",
        "wi.trial": "\u0627\u0644\u062A\u062C\u0631\u0628\u0629",
        "wi.change": "\u0627\u0644\u0641\u0631\u0642",
        "wi.need": "\u0627\u0644\u062D\u0627\u062C\u0629",
        "wi.points": "{d} \u0646\u0642\u0637\u0629",
        "wi.view": "\u0647\u0630\u0627 \u0627\u0644\u062F\u0648\u0631 \u064A\u0637\u0651\u0644\u0639 \u0641\u0642\u0637: \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0644\u0645\u0634\u0631\u0641/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0648\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636.",
        "wi.pick": "\u0627\u062E\u062A\u0631 \u062A\u062C\u0631\u0628\u0629: \u0646\u062F\u0627\u0621\u064B\u060C \u0623\u0648 \u0645\u0645\u0631\u0636\u064B\u0627\u060C \u0623\u0648 \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0625\u0634\u063A\u0627\u0644.",
        "adm.effect": "\u0645\u0627 \u064A\u063A\u0637\u064A\u0647 \u0627\u0644\u062C\u062F\u0648\u0644 \u0645\u0642\u0627\u0628\u0644 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A\u060C \u0627\u0644\u0622\u0646",
        "adm.capacity": "\u0627\u0644\u0633\u0639\u0629 (\u0623\u0633\u0631\u0651\u0629)",
        "adm.ratio": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636",
        "adm.rosterDay": "\u0627\u0644\u062C\u062F\u0648\u0644 07:00",
        "adm.rosterEve": "\u0627\u0644\u062C\u062F\u0648\u0644 15:00",
        "adm.rosterNight": "\u0627\u0644\u062C\u062F\u0648\u0644 23:00",
        "adm.level": "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637",
        "adm.warn": "\u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 (%)",
        "adm.urgent": "\u0627\u0644\u0639\u062A\u0628\u0629 \u0627\u0644\u0639\u0627\u062C\u0644\u0629 (%)",
        "adm.restore": "\u0627\u0633\u062A\u0631\u062C\u0627\u0639 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A",
        "adm.session": "\u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u064A\u0639\u064A\u062F \u0627\u0644\u062D\u0633\u0627\u0628 \u0644\u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637. \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A \u064A\u0639\u064A\u062F \u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0639\u0631\u0636 \u0643\u0645\u0627 \u0647\u064A.",
        "adm.isDefault": "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629",
        "adm.changed": "\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0645\u0639\u062F\u0651\u0644\u0629 \u0644\u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629",
        "adm.view": "\u0647\u0630\u0627 \u0627\u0644\u062F\u0648\u0631 \u064A\u0637\u0651\u0644\u0639 \u0641\u0642\u0637.",
        "adm.less": "\u0623\u0642\u0644",
        "adm.more": "\u0623\u0643\u062B\u0631",
        "pl.timeline": "\u0643\u0644 \u0625\u0639\u0627\u062F\u0629 \u062D\u0633\u0627\u0628\u060C \u0628\u0627\u0644\u0645\u0644\u0644\u064A \u062B\u0627\u0646\u064A\u0629 (\u0622\u062E\u0631 50 \u062D\u062F\u062B\u064B\u0627)",
        "pl.last": "\u0622\u062E\u0631 \u062D\u0633\u0627\u0628",
        "pl.futures": "\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629",
        "pl.ms": "\u0645\u062F\u0629 \u0627\u0644\u062D\u0633\u0627\u0628",
        "pl.feed": "\u062E\u0637 \u062D\u0643\u064A\u0645",
        "pl.version": "\u0646\u0633\u062E\u0629 \u0627\u0644\u062D\u0627\u0644\u0629",
        "pl.mode": "\u0627\u0644\u0648\u0636\u0639",
        "pl.tests": "\u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A",
        "pl.testsV": "npm test \u0639\u0646\u062F \u0622\u062E\u0631 \u0646\u0642\u0637\u0629 \u062A\u062D\u0642\u0642: \u0643\u0644\u0647\u0627 \u0646\u0627\u062C\u062D\u0629 (docs/NIGHT_LOG.md)",
        "pl.param": "\u0627\u0644\u0645\u0639\u0627\u0645\u0644",
        "pl.value": "\u0627\u0644\u0642\u064A\u0645\u0629",
        "pl.kind": "\u0627\u0644\u0646\u0648\u0639",
        "pl.source": "\u0627\u0644\u0645\u0635\u062F\u0631",
        "pl.all": "\u0627\u0644\u0643\u0644",
        "pl.hl7": "\u0631\u0633\u0627\u0626\u0644 HL7 \u0627\u0644\u0623\u062E\u064A\u0631\u0629",
        "pl.sims": "\u0627\u0644\u0645\u062D\u0627\u0643\u064A\u0627\u062A",
        "pl.orlist": "\u0623\u0631\u0633\u0644 \u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u063A\u062F",
        "pl.census": "\u0623\u0631\u0633\u0644 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 (\u062F\u062E\u0644 1 \xB7 \u062E\u0631\u062C 2)",
        "pl.self": "\u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629",
        "pl.status": "\u064A\u0639\u0645\u0644 \xB7 \u0645\u062D\u0627\u0643\u0627\u0629",
        "pl.capacity": "\u0627\u0644\u0633\u0639\u0629 {n} \xB7 \u0627\u0644\u0622\u0646 {now}",
        "pl.time": "\u0627\u0644\u0648\u0642\u062A",
        "pl.event": "\u0627\u0644\u062D\u062F\u062B",
        "pl.detail": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 (\u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637)",
        "pl.control": "\u0631\u0642\u0645 \u0627\u0644\u0631\u0633\u0627\u0644\u0629",
        "pl.type": "\u0627\u0644\u0646\u0648\u0639",
        "pl.ack": "\u0627\u0644\u0631\u062F",
        "br.title": "\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \xB7 {unit}",
        "br.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "br.odds": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0644\u0651\u0627 \u064A\u0643\u0641\u064A \u0627\u0644\u062C\u062F\u0648\u0644",
        "br.need": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 {level} \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644",
        "br.range": "\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u0639\u0642\u0648\u0644",
        "br.signals": "\u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A",
        "br.decisions": "\u0627\u0644\u0642\u0631\u0627\u0631\u0627\u062A",
        "br.none": "\u0644\u0627 \u0634\u064A\u0621",
        "br.generated": "\u0623\u064F\u0646\u0634\u0626 \u0627\u0644\u0633\u0627\u0639\u0629 {t} \xB7 \u0645\u062D\u0627\u0643\u0627\u0629: \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u0631\u0636\u0649 \u0648\u0647\u0645\u064A\u0648\u0646",
        "br.print": "\u0627\u0637\u0628\u0639 (A4)",
        "lg.amb": "\u0648\u0635\u0648\u0644 \u0627\u0644\u0625\u0633\u0639\u0627\u0641: \u0643\u0645 \u064A\u0635\u0644 \u0641\u0639\u0644\u064B\u0627 \u0645\u0645\u0646 \u0623\u064F\u0628\u0644\u063A \u0639\u0646\u0647\u0645",
        "lg.or": "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A: \u0643\u0645 \u064A\u064F\u0644\u063A\u0649 \u0645\u0645\u0627 \u062D\u064F\u062C\u0632",
        "lg.before": "\u0642\u0628\u0644 \u0627\u0644\u062A\u0639\u0644\u0645 (\u0627\u0644\u0645\u0639\u0631\u0641\u0629 \u0627\u0644\u0645\u0633\u0628\u0642\u0629)",
        "lg.after": "\u0627\u0644\u0622\u0646\u060C \u0628\u0639\u062F \u0627\u0644\u062A\u0633\u062C\u064A\u0644",
        "lg.ambFacts": "\u0627\u0644\u0645\u062A\u0648\u0633\u0637 {pct} \xB7 \u0646\u062F\u0627\u0621\u0627\u062A {calls} \xB7 \u0623\u064F\u0628\u0644\u063A {rep} \xB7 \u0648\u0635\u0644 {arr}",
        "lg.orFacts": "\u0627\u0644\u0645\u062A\u0648\u0633\u0637 {pct} \xB7 \u0642\u0648\u0627\u0626\u0645 {lists} \xB7 \u0645\u062D\u062C\u0648\u0632 {booked} \xB7 \u0645\u064F\u0644\u063A\u0649 {cancelled}",
        "lg.how": "\u0643\u0644 \u062A\u0633\u062C\u064A\u0644 \u064A\u062D\u0631\u0651\u0643 \u0627\u0644\u0645\u0646\u062D\u0646\u0649: \u062A\u0628\u064A\u0627\u0646 \u064A\u062A\u0639\u0644\u0645 \u0645\u0646 \u0627\u0644\u0648\u0627\u0642\u0639\u060C \u0648\u0644\u0627 \u064A\u064F\u0639\u062F\u064E\u0651\u0644 \u064A\u062F\u0648\u064A\u064B\u0627.",
        "in.calls": "\u0646\u062F\u0627\u0621\u0627\u062A \u0627\u0644\u0625\u0633\u0639\u0627\u0641",
        "in.call": "{id} \xB7 {cause} \xB7 {injured} \xB7 \u062E\u0644\u0627\u0644 {eta}",
        "in.counts": "{red} \u0623\u062D\u0645\u0631 \xB7 {yellow} \u0623\u0635\u0641\u0631 \xB7 {green} \u0623\u062E\u0636\u0631 \xB7 {aa} AA",
        "in.arrived": "\u0648\u0635\u0644 {n} \u0645\u0646 {total}",
        "in.record": "\u0633\u062C\u0651\u0644 \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646",
        "in.lists": "\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "in.list": "{id} \xB7 {n} \u0639\u0645\u0644\u064A\u0627\u062A \u0645\u062D\u062C\u0648\u0632\u0629",
        "in.cancelled": "\u0623\u064F\u0644\u063A\u064A {n} \u0645\u0646 {total}",
        "in.recordCancel": "\u0633\u062C\u0651\u0644 \u0627\u0644\u0645\u0644\u063A\u0627\u0629",
        "in.census": "\u062A\u062D\u062F\u064A\u062B\u0627\u062A \u0627\u0644\u0625\u0634\u063A\u0627\u0644",
        "in.batch": "{id} \xB7 \u062F\u062E\u0644 {a} \xB7 \u062E\u0631\u062C {d} \xB7 {aa} AA",
        "in.none": "\u0644\u0627 \u0625\u0634\u0627\u0631\u0627\u062A \u0628\u0639\u062F.",
        "or.script": "\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u063A\u062F \u0627\u0644\u0645\u062D\u062C\u0648\u0632\u0629 (\u0645\u062D\u0627\u0643\u064A \u062D\u0643\u064A\u0645)",
        "or.op": "{type} \xB7 {start} \xB7 {min} \u062F\u0642\u064A\u0642\u0629",
        "or.learned": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0630\u064A \u062A\u0639\u0644\u0645\u0647 \u062A\u0628\u064A\u0627\u0646: {pct}",
        "cs.now": "\u0627\u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0622\u0646: {n} (\u0627\u0644\u0628\u062F\u0627\u064A\u0629 {base}\u060C \u062F\u062E\u0644 {a}\u060C \u062E\u0631\u062C {d}\u060C \u0646\u064F\u0642\u0644 {t})",
        "us.accounts": "\u062D\u0633\u0627\u0628\u0627\u062A \u0648\u0647\u0645\u064A\u0629 (\u0623\u0631\u0642\u0627\u0645 \u0628\u0644\u0627 \u0623\u0633\u0645\u0627\u0621)",
        "us.matrix": "\u0645\u0635\u0641\u0648\u0641\u0629 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A (config/rbac.json)",
        "us.page": "\u0627\u0644\u0635\u0641\u062D\u0629",
        "net.done": "{status} \xB7 {id}: {n} \u0625\u0644\u0649 {to} \xB7 {min} \u062F\u0642\u064A\u0642\u0629. \u0633\u064F\u062C\u0651\u0644 \u0627\u0644\u0642\u0631\u0627\u0631 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642.",
        "stale.badge": "\u0628\u064A\u0627\u0646\u0627\u062A \u0642\u062F\u064A\u0645\u0629 \xB7 \u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B {t}",
        "state.offline": "\u063A\u064A\u0631 \u0645\u062A\u0635\u0644 \u0628\u062E\u0627\u062F\u0645 \u062A\u0628\u064A\u0627\u0646",
        "state.notYet": "\u0644\u0645 \u062A\u0635\u0644 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0639\u062F.",
        "menu.switch": "\u062A\u0628\u062F\u064A\u0644 \u0627\u0644\u062F\u0648\u0631",
        "menu.density": "\u0643\u062B\u0627\u0641\u0629 \u0627\u0644\u0639\u0631\u0636",
        "menu.comfortable": "\u0645\u0631\u064A\u062D\u0629",
        "menu.compact": "\u0645\u0636\u063A\u0648\u0637\u0629",
        "meta.updated": "\u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B {t}",
        "meta.source": "\u062D\u0643\u064A\u0645 \xB7 HL7 \xB7 \u0645\u062D\u0627\u0643\u0627\u0629",
        "delta.points|zero": "{d} \u0646\u0642\u0637\u0629",
        "delta.points|one": "{d} \u0646\u0642\u0637\u0629",
        "delta.points|two": "{d} \u0646\u0642\u0637\u0629",
        "delta.points|few": "{d} \u0646\u0642\u0627\u0637",
        "delta.points|many": "{d} \u0646\u0642\u0637\u0629",
        "delta.points|other": "{d} \u0646\u0642\u0637\u0629",
        "dist.series": "\u0639\u062F\u062F \u0627\u0644\u0644\u064A\u0627\u0644\u064A",
        "dist.short1": "\u0644\u0627 \u064A\u0643\u0641\u064A {nurses}",
        "dist.short2": "\u0648\u0644\u0627 \u0645\u0639 \u0645\u0645\u0631\u0636 {ord}",
        "dc.kicker": "\u0642\u0631\u0627\u0631 \xB7 {when}",
        "dc.q.ask": "\u0637\u0644\u0628 \u0645\u0645\u0631\u0636 {ord} \u0644\u0644\u064A\u0644\u0629\u061F",
        "dc.q.ok": "\u062C\u062F\u0648\u0644 \u0627\u0644\u0644\u064A\u0644\u0629 \u064A\u0643\u0641\u064A \xB7 \u0644\u0627 \u0642\u0631\u0627\u0631 \u0645\u0637\u0644\u0648\u0628",
        "dc.q.pending": "\u0637\u064F\u0644\u0628 \u0645\u0645\u0631\u0636 {ord} ({id}) \xB7 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "dc.q.approved": "\u0648\u0627\u0641\u0642\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0639\u0644\u0649 {id} \xB7 {nurses} \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 \u0627\u0644\u0644\u064A\u0644\u0629",
        "dc.q.request": "{id}: \u0645\u0645\u0631\u0636 {ord} \u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629. \u0646\u0648\u0627\u0641\u0642\u061F",
        "dc.q.noRequest": "\u0627\u0644\u0644\u064A\u0644\u0629 \u064A\u0646\u0642\u0635\u0647\u0627 \u0645\u0645\u0631\u0636 \xB7 \u0644\u0627 \u0637\u0644\u0628 \u0628\u0639\u062F \u0645\u0646 \u0645\u0634\u0631\u0641/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "dc.q.move": "\u0646\u0646\u0642\u0644 {n} \u0625\u0644\u0649 {to} \u0627\u0644\u0644\u064A\u0644\u0629\u061F \xB7 {min} \u062F\u0642\u064A\u0642\u0629",
        "dc.q.noMove": "\u0644\u0627 \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0627\u0644\u0622\u0646",
        "dc.reason": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0644\u0651\u0627 \u064A\u0643\u0641\u064A {nurses} \u0627\u0644\u0644\u064A\u0644\u0629 {*pct}",
        "dc.k.reason": "\u0627\u0644\u0633\u0628\u0628",
        "dc.k.why": "\u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D",
        "dc.k.data": "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
        "dc.k.range": "\u0639\u062F\u0645 \u0627\u0644\u064A\u0642\u064A\u0646",
        "dc.data": "{census} \u0641\u064A \u0627\u0644\u0648\u062D\u062F\u0629 \u0627\u0644\u0622\u0646 \xB7 {roster} \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 \xB7 {signals}",
        "dc.signals": "\u0646\u062F\u0627\u0621\u0627\u062A \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A: {ids}",
        "dc.signals.none": "\u0628\u0644\u0627 \u0646\u062F\u0627\u0621\u0627\u062A",
        "dc.range": "{range} \u0633\u0631\u064A\u0631\u064B\u0627 \u0641\u064A 80% \u0645\u0646 \u0627\u0644\u0644\u064A\u0627\u0644\u064A (P10\u2013P90)",
        "dc.opts": "\u0627\u0644\u062E\u064A\u0627\u0631\u0627\u062A \u0648\u0623\u062B\u0631\u0647\u0627 \u0639\u0644\u0649 \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629",
        "dc.opt.none": "\u0644\u0627 \u0646\u0641\u0639\u0644 \u0634\u064A\u0626\u064B\u0627",
        "dc.opt.nurse": "\u0645\u0645\u0631\u0636 {ord} \u0627\u0644\u0644\u064A\u0644\u0629",
        "dc.opt.move": "\u0646\u0642\u0644 \u0645\u0631\u064A\u0636 \u0648\u0627\u062D\u062F \u0627\u0644\u0644\u064A\u0644\u0629",
        "dc.rec": "\u0645\u0642\u062A\u0631\u062D",
        "dc.approve.ask": "\u0627\u0637\u0644\u0628 \u0627\u0644\u0645\u0645\u0631\u0636",
        "dc.decline.later": "\u0644\u0627 \u0627\u0644\u0622\u0646",
        "dc.approve": "\u0648\u0627\u0641\u0642",
        "dc.decline": "\u0627\u0631\u0641\u0636",
        "dc.approve.move": "\u0648\u0627\u0641\u0642 \u0639\u0644\u0649 \u0627\u0644\u0646\u0642\u0644",
        "dc.owner": "\u0627\u0644\u0642\u0631\u0627\u0631 \u0644\u0644\u0645\u0633\u0624\u0648\u0644 \u0627\u0644\u0645\u062E\u062A\u0635 \xB7 \u0643\u0644 \u0642\u0631\u0627\u0631 \u064A\u064F\u0633\u062C\u0651\u0644",
        "dc.why.role": "\u0635\u0627\u062D\u0628 \u0647\u0630\u0627 \u0627\u0644\u0642\u0631\u0627\u0631: {role}",
        "dc.why.pending": "\u0627\u0644\u0637\u0644\u0628 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0631\u0627\u0631 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "dc.why.none": "\u0644\u0627 \u0634\u064A\u0621 \u064A\u062D\u062A\u0627\u062C \u0642\u0631\u0627\u0631\u064B\u0627 \u0627\u0644\u0644\u064A\u0644\u0629",
        "dc.why.noRequest": "\u0644\u0627 \u0637\u0644\u0628 \u064A\u0646\u062A\u0638\u0631 \u0642\u0631\u0627\u0631\u064B\u0627 \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "dc.why.noMove": "\u0644\u0627 \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0627\u0644\u0622\u0646",
        "dc.done.logged": "\u0627\u0644\u0642\u0631\u0627\u0631 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642",
        "dc.logged": "\u0633\u064F\u062C\u0651\u0644 \u0627\u0644\u0642\u0631\u0627\u0631 \u0641\u064A \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642",
        "signin.big": "2,000",
        "signin.unit": "\u0645\u0633\u062A\u0642\u0628\u0644 \u0645\u062D\u062A\u0645\u0644 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629",
        "signin.sub": "\u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637\u060C \u0628\u0644\u0627 \u0623\u0633\u0645\u0627\u0621: \u0645\u0646 \u062D\u0643\u064A\u0645 \u0648\u0645\u0646 \u0646\u062F\u0627\u0621\u0627\u062A \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A.",
        "al.open": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
        "al.panel": "\u0627\u0644\u062A\u0646\u0628\u064A\u0647 {id}",
        "al.k.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "al.k.odds": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "al.k.threshold": "\u0627\u0644\u0639\u062A\u0628\u0629",
        "al.k.at": "\u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u0633\u0627\u0639\u0629",
        "al.k.to": "\u0625\u0644\u0649",
        "al.k.cause": "\u0622\u062E\u0631 \u0625\u0634\u0627\u0631\u0629",
        "al.k.state": "\u0627\u0644\u062D\u0627\u0644\u0629",
        "al.open.state": "\u0644\u0645 \u064A\u064F\u0637\u0651\u0644\u0639 \u0639\u0644\u064A\u0647 \u0628\u0639\u062F",
        "al.close": "\u0625\u063A\u0644\u0627\u0642",
        "busy.send": "\u062C\u0627\u0631\u064D \u0627\u0644\u0625\u0631\u0633\u0627\u0644\u2026",
        "busy.save": "\u062C\u0627\u0631\u064D \u0627\u0644\u062D\u0641\u0638\u2026",
        "src.link": "\u0645\u0635\u0627\u062F\u0631 \u0627\u0644\u0623\u0631\u0642\u0627\u0645",
        "pct.over": "\u0623\u0643\u062B\u0631 \u0645\u0646 99.5% \u0636\u0645\u0646 \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629",
        "chg.pair": "{before} \u2190 {now}",
        "chg.tiny": "\u062A\u063A\u064A\u0651\u0631 \u0623\u0642\u0644 \u0645\u0646 \u0646\u0642\u0637\u0629 \u0645\u0626\u0648\u064A\u0629",
        "chg.none": "\u0644\u0645 \u064A\u062A\u063A\u064A\u0651\u0631",
        "state.retry": "\u0623\u0639\u062F \u0627\u0644\u0645\u062D\u0627\u0648\u0644\u0629",
        "state.failed": "\u062A\u0639\u0630\u0651\u0631 \u062A\u062D\u0645\u064A\u0644 \u0647\u0630\u0647 \u0627\u0644\u0635\u0641\u062D\u0629.",
        "page.myrequests.name": "\u0637\u0644\u0628\u0627\u062A\u064A",
        "page.myrequests.purpose": "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 \u0627\u0644\u062A\u064A \u0623\u0631\u0633\u0644\u062A\u0647\u0627\u060C \u0628\u062E\u0637\u0648\u0627\u062A\u0647\u0627: \u062A\u0644\u063A\u064A \u0642\u0628\u0644 \u0627\u0644\u062A\u0623\u0643\u064A\u062F\u060C \u0648\u062A\u0633\u062C\u0651\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0628\u0639\u062F\u0647.",
        "page.capacity.name": "\u0627\u0644\u0633\u0639\u0629 \u0648\u0627\u0644\u0625\u0634\u063A\u0627\u0644",
        "page.capacity.purpose": "\u0627\u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0622\u0646\u060C \u0627\u0644\u062F\u0627\u062E\u0644\u0648\u0646 \u0648\u0627\u0644\u062E\u0627\u0631\u062C\u0648\u0646 \u0648\u0627\u0644\u0645\u0646\u0642\u0648\u0644\u0648\u0646\u060C \u0648\u0627\u0644\u062E\u0631\u0648\u062C \u0627\u0644\u0645\u062E\u0637\u0637\u060C \u0623\u0645\u0627\u0645 \u0627\u0644\u0633\u0639\u0629 \u0648\u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u062A\u064A \u0644\u0647\u0627 \u0645\u0645\u0631\u0636.",
        "act.ems-sent": "\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0646\u062F\u0627\u0621 \u0623\u0648 \u0625\u0644\u063A\u0627\u0624\u0647",
        "act.requests:assign": "\u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636 \u0644\u0644\u0637\u0644\u0628",
        "act.requests:confirm": "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "act.requests:start": "\u062A\u0633\u062C\u064A\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "act.requests:cancel": "\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0637\u0644\u0628",
        "act.transfers": "\u062A\u062D\u062F\u064A\u062B \u0645\u0631\u062D\u0644\u0629 \u0627\u0644\u0646\u0642\u0644",
        "sh.title": "{page} \xB7 \u062A\u0628\u064A\u0627\u0646 \xB7 \u0645\u062D\u0627\u0643\u0627\u0629",
        "sh.title.gate": "\u062A\u0628\u064A\u0627\u0646 \xB7 \u0648\u0636\u0639 \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629",
        "sh.skip": "\u062A\u062E\u0637\u064E\u0651 \u0625\u0644\u0649 \u0627\u0644\u0645\u062D\u062A\u0648\u0649",
        "sh.nav": "\u0635\u0641\u062D\u0627\u062A \u0647\u0630\u0627 \u0627\u0644\u062F\u0648\u0631",
        "sh.org.ems": "\u0627\u0644\u0625\u0633\u0639\u0627\u0641 \xB7 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A",
        "sh.org.to": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0650\u0644: {h}",
        "sh.org.platform": "\u0645\u0646\u0635\u0629 \u062A\u0628\u064A\u0627\u0646",
        "sh.org.all": "\u0643\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A",
        "sh.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629: {label}",
        "sh.shift.span": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629: {label} \xB7 {span}",
        "sh.t.scenario": "\u0648\u0642\u062A \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648",
        "sh.t.engine": "\u0622\u062E\u0631 \u062A\u0634\u063A\u064A\u0644 \u0644\u0644\u0645\u062D\u0631\u0643",
        "sh.t.data": "\u0622\u062E\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0635\u0644\u062A",
        "sh.t.none": "\u0644\u0645 \u064A\u0639\u0645\u0644 \u0628\u0639\u062F",
        "sh.t.noData": "\u0644\u0645 \u062A\u0635\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0639\u062F",
        "sh.t.sim": "\u0633\u0627\u0639\u0629 \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629\u060C \u0644\u0627 \u0627\u0644\u0648\u0642\u062A \u0627\u0644\u062D\u0642\u064A\u0642\u064A",
        "sh.t.real": "\u062A\u0627\u0631\u064A\u062E \u0648\u0648\u0642\u062A \u062D\u0642\u064A\u0642\u064A\u0627\u0646",
        "sh.acc.role": "\u0627\u0644\u062F\u0648\u0631",
        "sh.acc.hospital": "\u0627\u0644\u062C\u0647\u0629",
        "sh.acc.lang": "\u0627\u0644\u0644\u063A\u0629",
        "sh.demo": "\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0623\u062F\u0648\u0627\u0631 \xB7 \u0645\u062D\u0627\u0643\u0627\u0629",
        "sh.demo.tools": "\u0623\u062F\u0648\u0627\u062A \u0627\u0644\u062A\u062C\u0631\u0628\u0629",
        "sh.demo.role": "\u0627\u0644\u062F\u0648\u0631: {role}",
        "sh.demo.roles": "\u0628\u062F\u0651\u0644 \u0627\u0644\u062F\u0648\u0631",
        "sh.loading": "\u064A\u062D\u0645\u0651\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0647\u0630\u0627 \u0627\u0644\u062F\u0648\u0631\u2026",
        "sh.roles.pages": "\u0635\u0641\u062D\u0627\u062A\u0647",
        "act.audit": "\u0642\u0631\u0627\u0621\u0629 \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642",
        "tn.ctx.data": "\u0622\u062E\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0635\u0644\u062A {t}",
        "tn.ctx.nodata": "\u0644\u0645 \u062A\u0635\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \xB7 \u0622\u062E\u0631 \u062D\u0633\u0627\u0628 {t}",
        "tn.ctx.tonight": "\u0627\u0644\u0644\u064A\u0644\u0629 \xB7 {weekday} {date}",
        "tn.answer.need|one": "\u062A\u062D\u062A\u0627\u062C \u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 \u0645\u0645\u0631\u0636\u064B\u0627 \u0625\u0636\u0627\u0641\u064A\u064B\u0627",
        "tn.answer.need|two": "\u062A\u062D\u062A\u0627\u062C \u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 \u0645\u0645\u0631\u0636\u064E\u064A\u0646 \u0625\u0636\u0627\u0641\u064A\u064E\u0651\u064A\u0646",
        "tn.answer.need|few": "\u062A\u062D\u062A\u0627\u062C \u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 {n} \u0645\u0645\u0631\u0636\u064A\u0646 \u0625\u0636\u0627\u0641\u064A\u064A\u0646",
        "tn.answer.need|many": "\u062A\u062D\u062A\u0627\u062C \u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 {n} \u0645\u0645\u0631\u0636\u064B\u0627 \u0625\u0636\u0627\u0641\u064A\u064B\u0627",
        "tn.answer.need|other": "\u062A\u062D\u062A\u0627\u062C \u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 {n} \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A",
        "tn.answer.ok": "\u0627\u0644\u0639\u062F\u062F \u064A\u0643\u0641\u064A \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.why.call": "\u0646\u062F\u0627\u0621 {cause}: {injured}\u060C \u0627\u0644\u0648\u0635\u0648\u0644 \u062E\u0644\u0627\u0644 {min}",
        "tn.why.none": "\u0644\u0627 \u0646\u062F\u0627\u0621\u0627\u062A \u0627\u0644\u0644\u064A\u0644\u0629 \xB7 \u0627\u0644\u0631\u0642\u0645 \u0645\u0646 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0648\u0627\u0644\u062C\u062F\u0648\u0644 \u0648\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "tn.why.pair": "{pair} \u0628\u0639\u062F {change}",
        "tn.why.open": "\u0644\u064A\u0634 \u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0642\u0645\u061F",
        "tn.why.signal": "\u0627\u0644\u0625\u0634\u0627\u0631\u0629 {id}",
        "tn.change.other": "\u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B",
        "tn.panel.head": "\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629",
        "tn.shift.night": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u064A\u0629",
        "tn.shift.day": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0635\u0628\u0627\u062D\u064A\u0629",
        "tn.shift.eve": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0645\u0633\u0627\u0626\u064A\u0629",
        "tn.need": "\u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0648\u0646",
        "tn.roster": "\u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0648\u0646",
        "tn.gap.none": "\u0644\u0627 \u0641\u062C\u0648\u0629: \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0648\u0646 \u0628\u064A\u063A\u0637\u0651\u0648\u0627 {plan}.",
        "tn.gap|one": "\u0627\u0644\u0641\u062C\u0648\u0629 {*gap}: \u0645\u0645\u0631\u0636 \u0646\u0627\u0642\u0635 \u0639\u0646 {plan}.",
        "tn.gap|two": "\u0627\u0644\u0641\u062C\u0648\u0629 {*gap}: \u0645\u0645\u0631\u0636\u064E\u064A\u0646 \u0646\u0627\u0642\u0635\u064A\u0646 \u0639\u0646 {plan}.",
        "tn.gap|few": "\u0627\u0644\u0641\u062C\u0648\u0629 {*gap}: \u0645\u0645\u0631\u0636\u064A\u0646 \u0646\u0627\u0642\u0635\u064A\u0646 \u0639\u0646 {plan}.",
        "tn.gap|many": "\u0627\u0644\u0641\u062C\u0648\u0629 {*gap}: \u0645\u0645\u0631\u0636\u064B\u0627 \u0646\u0627\u0642\u0635\u064B\u0627 \u0639\u0646 {plan}.",
        "tn.gap|other": "\u0627\u0644\u0641\u062C\u0648\u0629 {*gap}: \u0645\u0645\u0631\u0636\u064A\u0646 \u0646\u0627\u0642\u0635\u064A\u0646 \u0639\u0646 {plan}.",
        "tn.plan.P75": "\u062E\u0637\u0629 \u0628\u062A\u0643\u0641\u064A \u0641\u064A 3 \u0645\u0646 \u0643\u0644 4 \u0644\u064A\u0627\u0644\u064A \u0645\u062D\u062A\u0645\u0644\u0629",
        "tn.plan.P80": "\u062E\u0637\u0629 \u0628\u062A\u0643\u0641\u064A \u0641\u064A 8 \u0645\u0646 \u0643\u0644 10 \u0644\u064A\u0627\u0644\u064A \u0645\u062D\u062A\u0645\u0644\u0629",
        "tn.plan.P90": "\u062E\u0637\u0629 \u0628\u062A\u0643\u0641\u064A \u0641\u064A 9 \u0645\u0646 \u0643\u0644 10 \u0644\u064A\u0627\u0644\u064A \u0645\u062D\u062A\u0645\u0644\u0629",
        "tn.risk": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635",
        "tn.after": "\u0645\u0639 \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A",
        "tn.after.planned": "\u0625\u0630\u0627 \u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "tn.act.ask": "\u0627\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627 \u0625\u0636\u0627\u0641\u064A\u064B\u0627",
        "tn.req.pending": "{id} \xB7 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0648\u0627\u0641\u0642\u0629 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "tn.req.approved": "{id} \xB7 \u0648\u0627\u0641\u0642\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \xB7 \u0645\u062E\u0637\u0637\u060C \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636",
        "tn.req.assigned": "{id} \xB7 \u062E\u064F\u0635\u0651\u0635 {nurse} \xB7 \u0645\u062E\u0637\u0637\u060C \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "tn.req.confirmed": "{id} \xB7 \u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0645\u0624\u0643\u064E\u0651\u062F \xB7 {nurse}",
        "tn.req.on_shift": "{id} \xB7 {nurse} \u0628\u0627\u0634\u0631 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tn.req.declined": "{id} \xB7 \u0631\u0641\u0636\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0627\u0644\u0637\u0644\u0628",
        "tn.req.cancelled": "{id} \xB7 \u0623\u064F\u0644\u063A\u064A \u0627\u0644\u0637\u0644\u0628",
        "tn.nurse.any": "\u0645\u0645\u0631\u0636",
        "tn.none": "\u0644\u0627 \u0642\u0631\u0627\u0631 \u0645\u0637\u0644\u0648\u0628 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.floor.now": "\u0627\u0644\u0622\u0646",
        "tn.floor.tonight": "\u0627\u0644\u0644\u064A\u0644\u0629 \xB7 \u0645\u062A\u0648\u0642\u0639",
        "tn.floor.view": "\u0645\u0627 \u064A\u0639\u0631\u0636\u0647 \u0627\u0644\u0645\u062E\u0637\u0637",
        "tn.floor.table": "\u0639\u0631\u0636 \u0643\u062C\u062F\u0648\u0644",
        "tn.floor.cap.tonight": "{when} \xB7 \u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0646 \u0646\u062D\u062A\u0627\u062C \u0643\u0644 \u0633\u0631\u064A\u0631",
        "tn.floor.cap.now": "\u0627\u0644\u0622\u0646 \xB7 {shift} \xB7 {census} \u0641\u064A \u0627\u0644\u0648\u062D\u062F\u0629 \xB7 {nurses} \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tn.floor.nonow": "\u062D\u0627\u0644\u0629 \u0627\u0644\u0648\u062D\u062F\u0629 \u0627\u0644\u0622\u0646 \u0644\u0645 \u062A\u0635\u0644 \u0628\u0639\u062F",
        "tn.floor.aria": "\u0645\u062E\u0637\u0637 \u0648\u062D\u062F\u0629 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629 \xB7 {n}",
        "tn.bed.aria": "\u0633\u0631\u064A\u0631 {n}: \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062D\u0627\u062C\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 {pct}\u060C {cover}",
        "tn.bed.ariaNow": "\u0633\u0631\u064A\u0631 {n}: {occ}\u060C {cover}",
        "tn.cover.covered": "\u0639\u0644\u064A\u0647 \u0645\u0645\u0631\u0636",
        "tn.cover.planned": "\u0639\u0644\u064A\u0647 \u0645\u0645\u0631\u0636 \u0645\u062E\u0637\u0637",
        "tn.cover.short": "\u0628\u062F\u0648\u0646 \u0645\u0645\u0631\u0636",
        "tn.occ.occupied": "\u0645\u0634\u063A\u0648\u0644 \u0627\u0644\u0622\u0646",
        "tn.occ.free": "\u0641\u0627\u0631\u063A",
        "tn.bed.occ": "\u0645\u0634\u063A\u0648\u0644",
        "tn.nurse.uncovered": "\u0628\u062F\u0648\u0646 \u0645\u0645\u0631\u0636",
        "tn.nurse.planned": "\u0645\u062E\u0637\u0637",
        "tn.nurse.confirmed": "\u0645\u0624\u0643\u064E\u0651\u062F",
        "tn.nurse.aria": "\u0645\u0645\u0631\u0636 {n}: \u0627\u0644\u0623\u0633\u0631\u0651\u0629 {range} \xB7 {kind}",
        "tn.nurse.ariaNone": "\u0628\u062F\u0648\u0646 \u0645\u0645\u0631\u0636: \u0627\u0644\u0623\u0633\u0631\u0651\u0629 {range}",
        "tn.key.title": "\u0627\u0644\u0645\u0641\u062A\u0627\u062D",
        "tn.key.bed": "\u0633\u0631\u064A\u0631 \u0639\u0646\u0627\u064A\u0629 \u0645\u0631\u0643\u0632\u0629",
        "tn.key.wall": "\u062C\u062F\u0627\u0631",
        "tn.key.door": "\u0628\u0627\u0628",
        "tn.key.covered": "\u0633\u0631\u064A\u0631 \u0639\u0644\u064A\u0647 \u0645\u0645\u0631\u0636",
        "tn.key.short": "\u0633\u0631\u064A\u0631 \u0628\u062F\u0648\u0646 \u0645\u0645\u0631\u0636",
        "tn.key.planned": "\u0645\u0645\u0631\u0636 \u0645\u062E\u0637\u0637\u060C \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u062A\u0623\u0643\u064A\u062F",
        "tn.key.occupied": "\u0633\u0631\u064A\u0631 \u0645\u0634\u063A\u0648\u0644 \u0627\u0644\u0622\u0646",
        "tn.key.free": "\u0633\u0631\u064A\u0631 \u0641\u0627\u0631\u063A",
        "tn.key.scale": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062D\u0627\u062C\u0629 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.key.lo": "0%",
        "tn.key.hi": "100%",
        "tn.key.rank": "\u0631\u0642\u0645 \u0627\u0644\u0633\u0631\u064A\u0631 = \u062A\u0631\u062A\u064A\u0628\u0647 \u0628\u0627\u0644\u062D\u0627\u062C\u0629 (\u0644\u0648 \u0627\u062D\u062A\u062C\u0646\u0627 17 \u0633\u0631\u064A\u0631\u064B\u0627)\u060C \u0645\u0634 \u0633\u0631\u064A\u0631 \u0623\u0648 \u0645\u0631\u064A\u0636 \u0645\u0639\u064A\u0651\u0646",
        "tn.tbl.caption": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062D\u0627\u062C\u0629 \u0644\u0643\u0644 \u0633\u0631\u064A\u0631 \u0627\u0644\u0644\u064A\u0644\u0629\u060C \u0648\u0645\u0646 \u064A\u063A\u0637\u064A\u0647",
        "tn.tbl.captionNow": "\u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0622\u0646\u060C \u0648\u0645\u0646 \u064A\u063A\u0637\u064A\u0647\u0627",
        "tn.tbl.bed": "\u0627\u0644\u0633\u0631\u064A\u0631",
        "tn.tbl.odds": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062D\u0627\u062C\u0629",
        "tn.tbl.state": "\u0627\u0644\u0622\u0646",
        "tn.tbl.cover": "\u0627\u0644\u0645\u0645\u0631\u0636",
        "tn.next.title": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u062E\u0644\u0627\u0644 \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "tn.next.sub": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0628\u0627\u0644\u062A\u0631\u062A\u064A\u0628 \u0627\u0644\u0632\u0645\u0646\u064A",
        "tn.next.top": "\u0627\u0644\u0623\u0639\u0644\u0649 \u062E\u0637\u0631\u064B\u0627",
        "tn.next.ask": "\u0627\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627",
        "tn.next.open": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
        "tn.next.req.pending": "{id} \xB7 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629",
        "tn.next.req.approved": "{id} \xB7 \u0645\u062E\u0637\u0637",
        "tn.next.req.assigned": "{id} \xB7 \u0645\u062E\u0637\u0637",
        "tn.next.req.confirmed": "{id} \xB7 \u0645\u0624\u0643\u064E\u0651\u062F",
        "tn.next.req.on_shift": "{id} \xB7 \u0628\u0627\u0634\u0631",
        "tn.next.req.declined": "{id} \xB7 \u0645\u0631\u0641\u0648\u0636",
        "tn.next.req.cancelled": "{id} \xB7 \u0645\u0644\u063A\u0649",
        "tn.details": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644: {n} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629 \u0648\u0645\u0635\u0627\u062F\u0631 \u0627\u0644\u0623\u0631\u0642\u0627\u0645",
        "tn.details.p80": "{level} = {beds}: {plan}\u060C \u064A\u0639\u0646\u064A {need} \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629.",
        "tn.whyp.title": "\u0644\u064A\u0634 \u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0642\u0645",
        "tn.al.warning": "\u062A\u0646\u0628\u064A\u0647",
        "tn.al.critical": "\u062A\u0646\u0628\u064A\u0647 \u0639\u0627\u062C\u0644",
        "tn.al.line": "{shift} \xB7 \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 {now} \xB7 \u0639\u0646\u062F \u0627\u0644\u062A\u0646\u0628\u064A\u0647 {at}",
        "tn.al.status.new": "\u062C\u062F\u064A\u062F",
        "tn.al.status.ongoing": "\u0645\u0633\u062A\u0645\u0631",
        "tn.al.status.rising": "\u062A\u0635\u0627\u0639\u062F",
        "tn.al.status.falling": "\u0627\u0646\u062E\u0641\u0636",
        "tn.al.status.closed": "\u0623\u064F\u063A\u0644\u0642",
        "tn.al.owner": "\u0623\u064F\u0628\u0644\u063A\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 {t}",
        "tn.al.acked": "\u0627\u0637\u0651\u0644\u0639\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 {t}",
        "tn.h72.table": "\u062C\u062F\u0648\u0644",
        "tn.h72.today": "\u0627\u0644\u064A\u0648\u0645",
        "tn.h72.ask": "\u0627\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627 \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tn.h72.risk": "\u0627\u0641\u062A\u062D \u0646\u0638\u0631\u0629 \u0627\u0644\u062E\u0637\u0631 \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tn.h72.noneed": "\u0644\u0627 \u0641\u062C\u0648\u0629 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tn.h72.paths": "{n} \u0645\u0633\u062A\u0642\u0628\u0644\u064B\u0627 \u0645\u0646 {total}",
        "tn.h72.th.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "tn.h72.th.range": "\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u0639\u0642\u0648\u0644 (P10\u2013P90)",
        "tn.h72.th.staffed": "\u064A\u063A\u0637\u064A\u0647 \u0627\u0644\u062C\u062F\u0648\u0644",
        "tn.h72.th.need": "\u0627\u0644\u0645\u0637\u0644\u0648\u0628 \xB7 \u0627\u0644\u0645\u062C\u062F\u0648\u0644",
        "tn.h72.th.risk": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "tn.h72.tableCap": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u062E\u0644\u0627\u0644 \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629: \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0648\u0627\u0644\u0645\u0645\u0631\u0636\u0648\u0646 \u0648\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "tn.issued": "\u0635\u062F\u0631 \u0627\u0644\u062A\u0648\u0642\u0639 {t}",
        "nb.shift": "{weekday} {date} \xB7 {time}",
        "nb.shift.tonight": "\u0627\u0644\u0644\u064A\u0644\u0629 \xB7 {weekday} {date} \xB7 {time}",
        "nb.shift.short": "{weekday} {date} \xB7 {time}",
        "nb.started": "\u0628\u062F\u0623\u062A",
        "nb.in": "\u0628\u0639\u062F {t} \u0633\u0627\u0639\u0629",
        "nb.issued": "\u0635\u062F\u0631 \u0627\u0644\u062A\u0648\u0642\u0639 {t} \xB7 {s}",
        "nb.issued.scen": "\u0648\u0642\u062A \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648: {s}",
        "nb.cond": "\u0645\u0634\u0631\u0648\u0637 \u0628\u0627\u0644\u062A\u0646\u0641\u064A\u0630",
        "nb.sim": "\u0645\u062D\u0627\u0643\u0627\u0629",
        "nb.step.pending": "\u0637\u0644\u0628",
        "nb.step.approved": "\u0645\u0648\u0627\u0641\u0642\u0629",
        "nb.step.assigned": "\u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636 \u0645\u0624\u0647\u0644",
        "nb.step.confirmed": "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "nb.step.on_shift": "\u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.req.st.pending": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629",
        "nb.req.st.approved": "\u0645\u0648\u0627\u0641\u0642 \u0639\u0644\u064A\u0647 \xB7 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0645\u0631\u0636",
        "nb.req.st.assigned": "\u062E\u064F\u0635\u0651\u0635 \u0645\u0645\u0631\u0636 \xB7 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u062A\u0623\u0643\u064A\u062F",
        "nb.req.st.confirmed": "\u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0645\u0624\u0643\u062F",
        "nb.req.st.on_shift": "\u0628\u0627\u0634\u0631 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.req.st.declined": "\u0645\u0631\u0641\u0648\u0636",
        "nb.req.st.cancelled": "\u0645\u0644\u063A\u0649",
        "nb.req.h.pending": "\u0637\u064F\u0644\u0628",
        "nb.req.h.approved": "\u0648\u0627\u0641\u0642\u062A \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "nb.req.h.assigned": "\u062E\u064F\u0635\u0651\u0635 \u0645\u0645\u0631\u0636",
        "nb.req.h.confirmed": "\u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "nb.req.h.on_shift": "\u0628\u0627\u0634\u0631 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.req.h.declined": "\u0631\u064F\u0641\u0636",
        "nb.req.h.cancelled": "\u0623\u064F\u0644\u063A\u064A",
        "nb.next": "\u0627\u0644\u062E\u0637\u0648\u0629 \u0627\u0644\u062A\u0627\u0644\u064A\u0629: {step} \xB7 {role}",
        "nb.eff.pending": "\u064A\u062E\u0641\u0636 \u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0645\u0646 {*now} \u0625\u0644\u0649 {*plus}",
        "nb.eff.now": "\u0627\u0644\u062E\u0637\u0631 \u0627\u0644\u0622\u0646 {*now}",
        "nb.eff.planned": "\u0627\u0644\u062E\u0637\u0631 \u0627\u0644\u0645\u0624\u0643\u062F {*now} \xB7 {*planned} \u0625\u0630\u0627 \u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641 (\u0645\u062E\u0637\u0637)",
        "nb.eff.confirmed": "\u0627\u0644\u062E\u0637\u0631 \u0627\u0644\u0622\u0646 {*now} \xB7 \u0627\u0644\u0645\u0624\u0643\u062F \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644: {roster}",
        "nb.act.approve": "\u0645\u0648\u0627\u0641\u0642\u0629",
        "nb.act.decline": "\u0631\u0641\u0636",
        "nb.act.assign": "\u062E\u0635\u0651\u0635 \u0627\u0644\u0645\u0645\u0631\u0636",
        "nb.act.confirm": "\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "nb.act.start": "\u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.act.cancel": "\u0623\u0644\u063A\u0650 \u0627\u0644\u0637\u0644\u0628",
        "nb.why.noNurse": "\u0644\u0627 \u0645\u0645\u0631\u0636 \u0645\u0624\u0647\u0644 \u0645\u062A\u0627\u062D \u0644\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.why.onShift": "\u0645\u0643\u0644\u0651\u0641 \u0628\u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.pick": "\u0627\u062E\u062A\u0631 \u0645\u0645\u0631\u0636\u064B\u0627 \u0645\u0624\u0647\u0644\u064B\u0627 \u0644\u0644\u0637\u0644\u0628 {id}",
        "nb.assign.title": "\u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636 \xB7 {id}",
        "nb.req.from": "\u0645\u0646 {who} \xB7 {unit}",
        "nb.req.starts": "\u062A\u0628\u062F\u0623",
        "nb.req.reason": "\u0627\u0644\u0633\u0628\u0628: {r}",
        "nb.req.nurse": "\u0627\u0644\u0645\u0645\u0631\u0636:",
        "nb.al.sev.warning": "\u062A\u0646\u0628\u064A\u0647",
        "nb.al.sev.critical": "\u0639\u0627\u062C\u0644",
        "nb.al.st.new": "\u062C\u062F\u064A\u062F",
        "nb.al.st.ongoing": "\u0645\u0633\u062A\u0645\u0631",
        "nb.al.st.rising": "\u062A\u0635\u0627\u0639\u062F",
        "nb.al.st.falling": "\u0627\u0646\u062E\u0641\u0636",
        "nb.al.st.closed": "\u0623\u064F\u063A\u0644\u0642",
        "nb.al.now": "\u0627\u0644\u0622\u0646",
        "nb.al.below": "\u062A\u062D\u062A \u0627\u0644\u0639\u062A\u0628\u0629",
        "nb.al.closedAt": "\u0623\u064F\u063A\u0644\u0642 {t}",
        "nb.al.since": "\u0645\u0646\u0630 {t}",
        "nb.al.acked": "\u0627\u0637\u0651\u0644\u0639\u062A {role} \xB7 {t}",
        "nb.al.cause": "\u0627\u0644\u0633\u0628\u0628: {c}",
        "nb.al.policy": "\u0627\u0644\u0633\u064A\u0627\u0633\u0629: \u062A\u0646\u0628\u064A\u0647 \u062D\u064A\u0646 \u064A\u0628\u0644\u063A \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 {warn}\u060C \u0648\u0639\u0627\u062C\u0644 \u0645\u0646 {urgent}\u060C \u0644\u0643\u0644 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u062E\u0644\u0627\u0644 {h} \u0633\u0627\u0639\u0629. \u064A\u064F\u0639\u0627\u062F \u0627\u0644\u062A\u0642\u064A\u064A\u0645 \u0628\u0639\u062F \u0643\u0644 \u0625\u062F\u062E\u0627\u0644\u060C \u0648\u064A\u064F\u063A\u0644\u0642 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 \u062D\u064A\u0646 \u064A\u0639\u0648\u062F \u0627\u0644\u0627\u062D\u062A\u0645\u0627\u0644 \u062A\u062D\u062A \u0627\u0644\u0639\u062A\u0628\u0629.",
        "nb.al.sub": "\u062D\u0627\u0644\u0629 \u0643\u0644 \u062A\u0646\u0628\u064A\u0647\u060C \u0648\u0627\u0644\u062E\u0637\u0631 \u0639\u0646\u062F \u0625\u0637\u0644\u0627\u0642\u0647 \u0648\u0627\u0644\u0622\u0646. \u0627\u0644\u0645\u063A\u0644\u0642\u0629 \u0641\u064A \u0627\u0644\u0623\u0633\u0641\u0644.",
        "nb.al.none": "\u0644\u0627 \u062A\u0646\u0628\u064A\u0647\u0627\u062A: \u0644\u0627 \u0645\u0646\u0627\u0648\u0628\u0629 \u062E\u0644\u0627\u0644 72 \u0633\u0627\u0639\u0629 \u0628\u0644\u063A\u062A \u0627\u0644\u0639\u062A\u0628\u0629.",
        "nb.al.h.state": "\u0627\u0644\u062D\u0627\u0644\u0629",
        "nb.al.h.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.al.h.trigger": "\u0639\u0646\u062F \u0627\u0644\u0625\u0637\u0644\u0627\u0642",
        "nb.al.h.now": "\u0627\u0644\u0622\u0646",
        "nb.al.h.hist": "\u0627\u0644\u0633\u062C\u0644",
        "nb.al.h.owner": "\u0627\u0644\u0645\u0633\u0624\u0648\u0644",
        "nb.al.h.act": "\u0627\u0644\u0625\u062C\u0631\u0627\u0621",
        "nb.risk.title": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639\u060C \u0627\u0644\u0623\u0639\u0644\u0649 \u062E\u0637\u0631\u064B\u0627 \u0623\u0648\u0644\u064B\u0627",
        "nb.risk.sub": "\u0627\u0644\u062E\u0637\u0631: \u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0644\u0651\u0627 \u064A\u0643\u0641\u064A \u0627\u0644\u0645\u0645\u0631\u0636\u0648\u0646 \u0627\u0644\u0645\u0624\u0643\u062F\u0648\u0646 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644\u060C \u0645\u0646 {n} \u0645\u0633\u062A\u0642\u0628\u0644 \u0645\u062D\u062A\u0645\u0644. \u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637.",
        "nb.risk.h.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.risk.h.p": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "nb.risk.h.need": "\u0627\u0644\u062D\u0627\u062C\u0629 \xB7 \u0627\u0644\u0645\u0624\u0643\u062F",
        "nb.risk.h.start": "\u062A\u0628\u062F\u0623",
        "nb.risk.h.open": "\u0645\u0641\u062A\u0648\u062D",
        "nb.risk.need": "{need} \xB7 {roster}",
        "nb.risk.planned": "\u0645\u062E\u0637\u0637: {roster} \xB7 {pct}",
        "nb.open.title": "\u0637\u0644\u0628\u0627\u062A \u062A\u0646\u062A\u0638\u0631 \u062E\u0637\u0648\u0629",
        "nb.open.sub": "\u0645\u0648\u0627\u0641\u0642\u0629 \u2190 \u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636 \u0645\u0624\u0647\u0644 \u2190 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641. \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u062A\u0631\u0641\u0639 \u0627\u0644\u062A\u063A\u0637\u064A\u0629 \u0627\u0644\u0645\u062E\u0637\u0637\u0629 \u0641\u0642\u0637\u060C \u0648\u0627\u0644\u062A\u0623\u0643\u064A\u062F \u064A\u0631\u0641\u0639 \u0627\u0644\u0645\u0624\u0643\u062F\u0629.",
        "nb.open.all": "\u0643\u0644 \u0627\u0644\u0637\u0644\u0628\u0627\u062A",
        "nb.open.none": "\u0644\u0627 \u0637\u0644\u0628\u0627\u062A \u0645\u0641\u062A\u0648\u062D\u0629. \u064A\u0637\u0644\u0628 \u0645\u0634\u0631\u0641/\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0645\u0645\u0631\u0636\u064B\u0627 \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u0644\u064A\u0644\u0629.",
        "nb.rq.title": "\u0643\u0644 \u0627\u0644\u0637\u0644\u0628\u0627\u062A",
        "nb.rq.sub": "\u0627\u0644\u0623\u062D\u062F\u062B \u0623\u0648\u0644\u064B\u0627. \u0643\u0644 \u062E\u0637\u0648\u0629 \u0628\u0648\u0642\u062A\u0647\u0627 \u0648\u0645\u0646 \u0642\u0627\u0645 \u0628\u0647\u0627.",
        "nb.rq.h.id": "\u0627\u0644\u0631\u0642\u0645",
        "nb.rq.h.who": "\u0627\u0644\u0637\u0627\u0644\u0628 \xB7 \u0627\u0644\u0648\u062D\u062F\u0629",
        "nb.rq.h.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.rq.h.count": "\u0627\u0644\u0639\u062F\u062F",
        "nb.rq.h.reason": "\u0627\u0644\u0633\u0628\u0628",
        "nb.rq.h.owner": "\u0627\u0644\u0645\u0633\u0624\u0648\u0644",
        "nb.rq.h.time": "\u0627\u0644\u0648\u0642\u062A",
        "nb.rq.h.status": "\u0627\u0644\u062D\u0627\u0644\u0629 \u0648\u0627\u0644\u0633\u062C\u0644",
        "nb.rq.h.act": "\u0627\u0644\u0625\u062C\u0631\u0627\u0621",
        "nb.mine.title": "\u0637\u0644\u0628\u0627\u062A \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629",
        "nb.mine.sub": "\u0643\u0644 \u0637\u0644\u0628 \u0628\u062E\u0637\u0648\u0627\u062A\u0647. \u062A\u0644\u063A\u064A \u0627\u0644\u0637\u0644\u0628 \u0642\u0628\u0644 \u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641\u060C \u0648\u062A\u0633\u062C\u0651\u0644 \u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0628\u0639\u062F \u0627\u0644\u062A\u0623\u0643\u064A\u062F.",
        "nb.mine.none": "\u0644\u0627 \u0637\u0644\u0628\u0627\u062A \u0628\u0639\u062F. \u0627\u0637\u0644\u0628 \u0645\u0645\u0631\u0636\u064B\u0627 \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u0644\u064A\u0644\u0629.",
        "nb.net.sub": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636 \u0645\u062A\u0648\u0642\u0639\u0629 \u0627\u0644\u0641\u0631\u0627\u063A: \u0627\u0644\u0622\u0646 (\u0645\u0639\u0631\u0648\u0641)\u060C \u062B\u0645 \u0628\u0639\u062F 24 \u064848 \u064872 \u0633\u0627\u0639\u0629 (P50\u060C \u0648\u0627\u0644\u0645\u062F\u0649 P10\u2013P80 \u062A\u062D\u062A\u0647). \u0631\u062A\u0651\u0628 \u0628\u0627\u0644\u0636\u063A\u0637 \u0639\u0644\u0649 \u0639\u0646\u0648\u0627\u0646 \u0627\u0644\u0639\u0645\u0648\u062F.",
        "nb.net.def.nofree": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0645\u0627 \u0641\u064A \u0633\u0631\u064A\u0631 (\u0627\u0644\u0634\u0628\u0643\u0629): \u062D\u0635\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u062A\u064A \u064A\u0643\u0648\u0646 \u0641\u064A\u0647\u0627 \u0643\u0644 \u0633\u0631\u064A\u0631 \u0644\u0647 \u0645\u0645\u0631\u0636 \u0645\u0634\u063A\u0648\u0644\u064B\u0627 \u0639\u0646\u062F \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0641\u0644\u0627 \u0645\u0643\u0627\u0646 \u0644\u0645\u0631\u064A\u0636 \u062C\u062F\u064A\u062F.",
        "nb.net.def.short": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0646\u0642\u0635 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 (\u0627\u0644\u0639\u0646\u0627\u064A\u0629): \u062D\u0635\u0629 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u062A\u064A \u064A\u062D\u062A\u0627\u062C \u0641\u064A\u0647\u0627 \u0627\u0644\u0645\u0631\u0636\u0649 \u0623\u0633\u0631\u0651\u0629 \u0623\u0643\u062B\u0631 \u0645\u0645\u0627 \u064A\u063A\u0637\u064A\u0647 \u0627\u0644\u0645\u0645\u0631\u0636\u0648\u0646 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644. \u0627\u0644\u0623\u0648\u0644 \u064A\u0639\u062F\u0651 \u0627\u0644\u0627\u0645\u062A\u0644\u0627\u0621 \u0627\u0644\u062A\u0627\u0645 \u0623\u064A\u0636\u064B\u0627\u060C \u0641\u0647\u0648 \u0623\u0639\u0644\u0649 \u0623\u0648 \u0645\u0633\u0627\u0648\u064D \u0644\u0647 \u062F\u0627\u0626\u0645\u064B\u0627.",
        "nb.net.def.range": "\u0627\u0644\u0645\u062F\u0649 \u0647\u0646\u0627 P10\u2013P80 \u0644\u0623\u0646 P80 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637: \u0637\u0631\u0641\u0647 \u0627\u0644\u0623\u062F\u0646\u0649 \u0647\u0648 \u0645\u0627 \u064A\u0628\u0642\u0649 \u0641\u0627\u0631\u063A\u064B\u0627 \u0625\u0630\u0627 \u062C\u0627\u0621\u062A \u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062E\u0637\u0629. \u0635\u0641\u062D\u0629 \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629 \u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u062A\u0639\u0631\u0636 P10\u2013P90 (8 \u0645\u0646 \u0643\u0644 10 \u0644\u064A\u0627\u0644\u064D \u0645\u062D\u062A\u0645\u0644\u0629) \u0644\u0623\u0646\u0647\u0627 \u062A\u0635\u0641 \u0627\u0644\u062D\u0627\u062C\u0629 \u0646\u0641\u0633\u0647\u0627.",
        "nb.net.h.hosp": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "nb.net.h.now": "\u0641\u0627\u0631\u063A \u0627\u0644\u0622\u0646",
        "nb.net.h.nofree": "\u0644\u0627 \u0633\u0631\u064A\u0631 \u0628\u0639\u062F 24 \u0633\u0627\u0639\u0629",
        "nb.net.h.travel": "\u0627\u0644\u0645\u0633\u0627\u0641\u0629",
        "nb.net.h.census": "\u0627\u0644\u0645\u0631\u0636\u0649 \xB7 \u0627\u0644\u0633\u0639\u0629",
        "nb.net.id": "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A {id}",
        "nb.net.ofStaffed": "\u0645\u0646 {n} \u0644\u0647\u0627 \u0645\u0645\u0631\u0636",
        "nb.net.census": "{n} / {cap}",
        "nb.net.range": "{lo} \u0625\u0644\u0649 {hi}",
        "nb.net.charts": "\u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0641\u0627\u0631\u063A\u0629 \u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0639\u0644\u0649 \u0645\u062D\u0648\u0631 \u0648\u0627\u062D\u062F",
        "nb.net.chartsSub": "\u0627\u0644\u0645\u062D\u0648\u0631: \u0623\u0633\u0631\u0651\u0629 \u0641\u0627\u0631\u063A\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636\u060C \u0648\u0645\u0627 \u062A\u062D\u062A \u0627\u0644\u0635\u0641\u0631 \u0639\u062C\u0632. \u0627\u0644\u0631\u0642\u0645 \u0641\u0648\u0642 \u0643\u0644 \u0646\u0642\u0637\u0629 \u0647\u0648 P50.",
        "nb.net.alt": "\u0627\u0644\u062C\u062F\u0648\u0644 \u0623\u0639\u0644\u0627\u0647 \u064A\u062D\u0645\u0644 \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0646\u0641\u0633\u0647\u0627.",
        "nb.net.x.now": "\u0627\u0644\u0622\u0646",
        "nb.net.x.h": "+{h} \u0633",
        "nb.net.lg.band": "\u0627\u0644\u0645\u062F\u0649 P10\u2013P80",
        "nb.net.lg.p50": "P50",
        "nb.net.lg.zero": "0 = \u0644\u0627 \u0633\u0631\u064A\u0631 \u0641\u0627\u0631\u063A",
        "nb.tr.title": "{n} \u0625\u0644\u0649 {to} \xB7 {min} \u062F\u0642\u064A\u0642\u0629",
        "nb.tr.st.proposed": "\u0645\u0642\u062A\u0631\u062D",
        "nb.tr.st.awaiting_receiver": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0628\u0648\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644",
        "nb.tr.st.accepted": "\u0645\u0642\u0628\u0648\u0644 \u0648\u0645\u062D\u062C\u0648\u0632",
        "nb.tr.st.awaiting_transport": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0646\u0642\u0644",
        "nb.tr.st.departed": "\u063A\u0627\u062F\u0631",
        "nb.tr.st.arrived": "\u0648\u0635\u0644",
        "nb.tr.st.complete": "\u0645\u0643\u062A\u0645\u0644",
        "nb.tr.st.cancelled": "\u0645\u0644\u063A\u0649",
        "nb.tr.do.awaiting_receiver": "\u0623\u0631\u0633\u0644 \u0644\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644",
        "nb.tr.do.accepted": "\u0633\u062C\u0651\u0644 \u0642\u0628\u0648\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644",
        "nb.tr.do.awaiting_transport": "\u0627\u0637\u0644\u0628 \u0627\u0644\u0646\u0642\u0644",
        "nb.tr.do.departed": "\u0633\u062C\u0651\u0644 \u0627\u0644\u0645\u063A\u0627\u062F\u0631\u0629",
        "nb.tr.do.arrived": "\u0633\u062C\u0651\u0644 \u0627\u0644\u0648\u0635\u0648\u0644",
        "nb.tr.do.complete": "\u0623\u063A\u0644\u0642 \u0627\u0644\u0646\u0642\u0644",
        "nb.tr.receiver": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644 (\u0645\u062D\u0627\u0643\u0627\u0629)",
        "nb.tr.cond": "\u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0644\u0645 \u064A\u062A\u063A\u064A\u0651\u0631 \u0628\u0639\u062F: \u064A\u062A\u063A\u064A\u0651\u0631 \u0639\u0646\u062F \xAB\u063A\u0627\u062F\u0631\xBB. \u0627\u0644\u0623\u062B\u0631 \u0627\u0644\u0622\u0646 \u0645\u062E\u0637\u0637\u060C \u0645\u0634\u0631\u0648\u0637 \u0628\u0627\u0644\u062A\u0646\u0641\u064A\u0630.",
        "nb.tr.simNote": "\u062E\u0637\u0648\u062A\u0627 \u0627\u0644\u0642\u0628\u0648\u0644 \u0648\u0627\u0644\u0648\u0635\u0648\u0644 \u064A\u0642\u0648\u0645 \u0628\u0647\u0645\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u061B \u0641\u064A \u0647\u0630\u0627 \u0627\u0644\u0639\u0631\u0636 \u062A\u064F\u062D\u0627\u0643\u064A\u0627\u0646.",
        "nb.tr.sim": "\u062E\u0637\u0648\u0629 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644 \xB7 \u0645\u062D\u0627\u0643\u0627\u0629",
        "nb.tr.cancel": "\u0623\u0644\u063A\u0650 \u0627\u0644\u0646\u0642\u0644",
        "nb.tr.history": "\u0627\u0644\u0633\u062C\u0644",
        "nb.tr.census": "\u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0627\u0644\u0622\u0646",
        "nb.tr.plannedOut": "\u062E\u0631\u0648\u062C \u0645\u062E\u0637\u0637",
        "nb.tr.rule": "\u064A\u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0639\u0646\u062F \xAB\u063A\u0627\u062F\u0631\xBB \u0641\u0642\u0637. \u0644\u0627 \u0646\u0642\u0644 \u0628\u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629\u060C \u0648\u0643\u0644 \u062E\u0637\u0648\u0629 \u062A\u064F\u0633\u062C\u0651\u0644.",
        "nb.tr.none": "\u0644\u0627 \u0646\u0642\u0644\u0627\u062A \u0628\u0639\u062F. \u0627\u0642\u062A\u0631\u0627\u062D\u0627\u062A \u0627\u0644\u0646\u0642\u0644 \u062A\u0638\u0647\u0631 \u0641\u064A \u0635\u0641\u062D\u0629 \u0627\u0644\u0634\u0628\u0643\u0629.",
        "nb.cap.title": "\u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0648\u0627\u0644\u0633\u0639\u0629 \u0627\u0644\u0622\u0646",
        "nb.cap.sub": "\u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0643\u0645\u0627 \u0648\u0635\u0644\u062A \u0645\u0646 \u062D\u0643\u064A\u0645 (\u0645\u062D\u0627\u0643\u0627\u0629). \u0644\u0627 \u062A\u0648\u0642\u0639 \u0647\u0646\u0627: \u0627\u0644\u062A\u0648\u0642\u0639 \u0641\u064A \u0635\u0641\u062D\u0629 \u0627\u0644\u0634\u0628\u0643\u0629.",
        "nb.cap.now": "\u0627\u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0622\u0646",
        "nb.cap.base": "\u0641\u064A \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0639\u0631\u0636",
        "nb.cap.in": "\u062F\u062E\u0644\u0648\u0627",
        "nb.cap.out": "\u062E\u0631\u062C\u0648\u0627",
        "nb.cap.moved": "\u0646\u064F\u0642\u0644\u0648\u0627 \u0625\u0644\u0649 \u0645\u0633\u062A\u0634\u0641\u0649 \u0622\u062E\u0631",
        "nb.cap.planned": "\u062E\u0631\u0648\u062C \u0645\u062E\u0637\u0637 \u0628\u0627\u0644\u0646\u0642\u0644",
        "nb.cap.capacity": "\u0627\u0644\u0633\u0639\u0629 (\u0623\u0633\u0631\u0651\u0629)",
        "nb.cap.staffed": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636 \u0627\u0644\u0622\u0646",
        "nb.cap.shift": "{label} \xB7 {roster}",
        "nb.cap.free": "\u0633\u0631\u064A\u0631 \u0641\u0627\u0631\u063A \u0644\u0647 \u0645\u0645\u0631\u0636 \u0627\u0644\u0622\u0646",
        "nb.cap.batches": "\u062A\u062D\u062F\u064A\u062B\u0627\u062A \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0645\u0646 \u062D\u0643\u064A\u0645",
        "nb.cap.noBatch": "\u0644\u0645 \u064A\u0635\u0644 \u062A\u062D\u062F\u064A\u062B \u0625\u0634\u063A\u0627\u0644 \u0628\u0639\u062F.",
        "nb.cap.h.id": "\u0627\u0644\u062F\u0641\u0639\u0629",
        "nb.cap.h.at": "\u0648\u0635\u0644\u062A",
        "nb.cap.h.in": "\u062F\u062E\u0644",
        "nb.cap.h.out": "\u062E\u0631\u062C",
        "nb.cap.note": "\u064A\u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u062D\u064A\u0646 \u064A\u0635\u0644 \u0627\u0644\u0646\u0642\u0644 \u0625\u0644\u0649 \xAB\u063A\u0627\u062F\u0631\xBB \u0641\u0642\u0637\u061B \u0642\u0628\u0644\u0647\u0627 \u0627\u0644\u0646\u0642\u0644 \u0645\u0634\u0631\u0648\u0637 \u0628\u0627\u0644\u062A\u0646\u0641\u064A\u0630.",
        "nb.cap.lg.occ": "\u0645\u0634\u063A\u0648\u0644",
        "nb.cap.lg.free": "\u0641\u0627\u0631\u063A \u0644\u0647 \u0645\u0645\u0631\u0636",
        "nb.cap.lg.unstaffed": "\u0628\u0644\u0627 \u0645\u0645\u0631\u0636",
        "nb.cap.lg.planned": "\u062E\u0631\u0648\u062C \u0645\u062E\u0637\u0637",
        "nb.wi.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.wi.minus": "\u0645\u0645\u0631\u0636 \u063A\u0627\u0626\u0628: \u0623\u0646\u0642\u0635 \u0627\u0644\u062C\u062F\u0648\u0644 \u0645\u0645\u0631\u0636\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627",
        "nb.wi.plus": "\u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A: \u0632\u0650\u062F \u0627\u0644\u062C\u062F\u0648\u0644 \u0645\u0645\u0631\u0636\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627",
        "nb.wi.census.m": "\u0623\u0646\u0642\u0635 \u0627\u0644\u0625\u0634\u063A\u0627\u0644: {n} \u0623\u0642\u0644",
        "nb.wi.census.p": "\u0632\u0650\u062F \u0627\u0644\u0625\u0634\u063A\u0627\u0644: {n} \u0623\u0643\u062B\u0631",
        "nb.wi.census.z": "\u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0628\u0644\u0627 \u062A\u063A\u064A\u064A\u0631",
        "nb.wi.h.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "em.pick.call": "\u0627\u062E\u062A\u0631 \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.pick.lang": "\u0644\u063A\u0629 \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.start.ready": "\u0644\u0645 \u064A\u0628\u062F\u0623 \u0628\u0639\u062F. \u0627\u0636\u063A\u0637 \xAB\u0634\u063A\u0651\u0644 \u0627\u0644\u0646\u062F\u0627\u0621\xBB.",
        "em.start.at": "\u0628\u062F\u0623 \u0627\u0644\u0646\u062F\u0627\u0621 {time}",
        "em.pause": "\u0625\u064A\u0642\u0627\u0641 \u0645\u0624\u0642\u062A",
        "em.resume": "\u062A\u0627\u0628\u0639 \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.replay": "\u0645\u0646 \u0627\u0644\u0628\u062F\u0627\u064A\u0629",
        "em.words": "\u0646\u0635 \u0627\u0644\u0646\u062F\u0627\u0621\u060C \u0643\u0644\u0645\u0629 \u0628\u0643\u0644\u0645\u0629 \u0645\u0639 \u0627\u0644\u0635\u0648\u062A",
        "em.review.wait": "\u062A\u0638\u0647\u0631 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0647\u0646\u0627 \u0628\u0639\u062F \u0633\u0645\u0627\u0639 \u0627\u0644\u0646\u062F\u0627\u0621.",
        "em.review.reading": "\u064A\u0642\u0631\u0623 \u0627\u0644\u0645\u062D\u0644\u0651\u0644 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0645\u0646 \u0627\u0644\u0646\u062F\u0627\u0621\u2026",
        "em.update.title": "\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.update.note": "\u0627\u0644\u062A\u062D\u062F\u064A\u062B \u064A\u0644\u063A\u064A {id} \u0648\u064A\u0631\u0633\u0644 \u0645\u0643\u0627\u0646\u0647 \u0646\u062F\u0627\u0621\u064B \u0628\u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0627\u0644\u062C\u062F\u064A\u062F\u0629.",
        "em.f.cause": "\u0627\u0644\u0633\u0628\u0628",
        "em.f.red": "\u0623\u062D\u0645\u0631 \xB7 \u062D\u0631\u062C",
        "em.f.yellow": "\u0623\u0635\u0641\u0631 \xB7 \u0645\u062A\u0648\u0633\u0637",
        "em.f.green": "\u0623\u062E\u0636\u0631 \xB7 \u0628\u0633\u064A\u0637",
        "em.f.total": "\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0643\u0645\u0627 \u0642\u064A\u0644 \u0641\u064A \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.f.eta_min": "\u0627\u0644\u0648\u0635\u0648\u0644 \u062E\u0644\u0627\u0644",
        "em.hospital.demo": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u062A\u062C\u0631\u064A\u0628\u064A",
        "em.dec.red": "\u0623\u0646\u0642\u0635 \u0639\u062F\u062F \u0627\u0644\u0623\u062D\u0645\u0631",
        "em.inc.red": "\u0632\u0650\u062F \u0639\u062F\u062F \u0627\u0644\u0623\u062D\u0645\u0631",
        "em.dec.yellow": "\u0623\u0646\u0642\u0635 \u0639\u062F\u062F \u0627\u0644\u0623\u0635\u0641\u0631",
        "em.inc.yellow": "\u0632\u0650\u062F \u0639\u062F\u062F \u0627\u0644\u0623\u0635\u0641\u0631",
        "em.dec.green": "\u0623\u0646\u0642\u0635 \u0639\u062F\u062F \u0627\u0644\u0623\u062E\u0636\u0631",
        "em.inc.green": "\u0632\u0650\u062F \u0639\u062F\u062F \u0627\u0644\u0623\u062E\u0636\u0631",
        "em.dec.total": "\u0623\u0646\u0642\u0635 \u0627\u0644\u0645\u062C\u0645\u0648\u0639",
        "em.inc.total": "\u0632\u0650\u062F \u0627\u0644\u0645\u062C\u0645\u0648\u0639",
        "em.why.min": "\u0644\u0627 \u0623\u0642\u0644 \u0645\u0646 \u0635\u0641\u0631.",
        "em.why.max": "\u0627\u0644\u062D\u062F 60 \u0644\u0643\u0644 \u062D\u0642\u0644.",
        "em.sum.off": "\u0627\u0644\u0645\u062C\u0645\u0648\u0639 {total}\u060C \u0648\u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0645\u0639\u064B\u0627 {red} + {yellow} + {green}. \u0635\u062D\u0651\u062D \u0623\u062D\u062F\u0647\u0645\u0627 \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644.",
        "em.privacy": "\u0644\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0628\u062A\u0648\u0635\u0644 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0628\u0633",
        "em.update.send": "\u0623\u0631\u0633\u0644 \u0627\u0644\u062A\u062D\u062F\u064A\u062B",
        "em.back": "\u062A\u0631\u0627\u062C\u0639",
        "em.why.play": "\u0634\u063A\u0651\u0644 \u0627\u0644\u0646\u062F\u0627\u0621 \u0623\u0648\u0644\u064B\u0627\u060C \u0641\u064A\u0642\u0631\u0623 \u0627\u0644\u0645\u062D\u0644\u0651\u0644 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0645\u0646\u0647.",
        "em.why.counts": "\u0643\u0644 \u0639\u062F\u062F \u064A\u062C\u0628 \u0623\u0646 \u064A\u0643\u0648\u0646 \u0645\u0646 0 \u0625\u0644\u0649 60.",
        "em.why.sum": "\u0627\u0644\u0645\u062C\u0645\u0648\u0639 \u0644\u0627 \u064A\u0633\u0627\u0648\u064A \u0627\u0644\u0623\u0644\u0648\u0627\u0646 \u0627\u0644\u062B\u0644\u0627\u062B\u0629.",
        "em.why.none": "\u0623\u062F\u062E\u0644 \u0645\u0635\u0627\u0628\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",
        "em.why.cause": "\u0627\u062E\u062A\u0631 \u0627\u0644\u0633\u0628\u0628.",
        "em.why.eta": "\u0627\u062E\u062A\u0631 \u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644.",
        "em.why.unsure": "\u062A\u062D\u0642\u0642 \u0623\u0648\u0644\u064B\u0627 \u0645\u0646: {fields}.",
        "em.why.receiver": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0644\u0627 \u064A\u0633\u062A\u0642\u0628\u0644 \u0646\u062F\u0627\u0621\u0627\u062A \u0627\u0644\u0622\u0646.",
        "em.why.sent": "\u0623\u064F\u0631\u0633\u0644 \u0627\u0644\u0646\u062F\u0627\u0621. \u0644\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0627\u0636\u063A\u0637 \xAB\u062D\u062F\u0651\u062B \u0627\u0644\u0646\u062F\u0627\u0621\xBB.",
        "em.ack": "\u0627\u0633\u062A\u0644\u0645 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0646\u062F\u0627\u0621 \xB7 {time}",
        "em.ack.wait": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649\u2026",
        "em.eta.in": "\u062E\u0644\u0627\u0644 {eta}",
        "em.replaces": "\u064A\u062D\u0644\u0651 \u0645\u062D\u0644 {id}",
        "em.update": "\u062D\u062F\u0651\u062B \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.cancel": "\u0623\u0644\u063A\u0650 \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.new": "\u0646\u062F\u0627\u0621 \u062C\u062F\u064A\u062F \u0622\u062E\u0631",
        "em.cancel.q": "\u0633\u064A\u064F\u0644\u063A\u0649 \u0627\u0644\u0646\u062F\u0627\u0621 {id} \u0648\u064A\u064F\u0633\u062D\u0628 \u0645\u0646 \u062A\u0648\u0642\u0639 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649. \u0645\u062A\u0623\u0643\u062F\u061F",
        "em.cancel.yes": "\u0646\u0639\u0645\u060C \u0623\u0644\u063A\u0650 \u0627\u0644\u0646\u062F\u0627\u0621",
        "em.cancelled.line": "\u0623\u064F\u0644\u063A\u064A \u0627\u0644\u0646\u062F\u0627\u0621 {id}\u060C \u0648\u0633\u064F\u062D\u0628 \u0645\u0646 \u062A\u0648\u0642\u0639 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "em.status.active": "\u0646\u0634\u0637",
        "em.status.cancelled": "\u0645\u0644\u063A\u0649",
        "em.status.replaced": "\u0627\u0633\u062A\u064F\u0628\u062F\u0644 \u0628\u0640 {id}",
        "em.sent.h": "\u0646\u062F\u0627\u0621\u0627\u062A\u0643 \u0625\u0644\u0649 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "em.sent.none": "\u0644\u0645 \u062A\u064F\u0631\u0633\u0644 \u0646\u062F\u0627\u0621\u0627\u062A \u0628\u0639\u062F. \u0627\u0628\u062F\u0623 \u0645\u0646 \xAB\u0646\u062F\u0627\u0621 \u062C\u062F\u064A\u062F\xBB.",
        "em.sent.title": "{cause} \xB7 {injured} \xB7 \u062E\u0644\u0627\u0644 {eta}",
        "em.sent.at": "\u0623\u064F\u0631\u0633\u0644 {time}",
        "em.sent.ack": "\u0627\u0633\u062A\u0644\u0645 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 {time}",
        "em.sent.ackWait": "\u0644\u0645 \u064A\u0643\u062A\u0645\u0644 \u0627\u0644\u0627\u0633\u062A\u0644\u0627\u0645 \u0628\u0639\u062F",
        "em.sent.cancelledAt": "\u0623\u064F\u0644\u063A\u064A {time}",
        "em.sent.edit": "\u062D\u062F\u0651\u062B",
        "em.sent.cancel": "\u0623\u0644\u063A\u0650",
        "em.in.callsSub": "\u0643\u0644 \u0646\u062F\u0627\u0621 \u063A\u064A\u0651\u0631 \u0627\u0644\u062A\u0648\u0642\u0639. \u0628\u0639\u062F \u0648\u0635\u0648\u0644 \u0627\u0644\u0645\u0635\u0627\u0628\u064A\u0646 \u0633\u062C\u0651\u0644 \u0643\u0645 \u0648\u0635\u0644 \u0641\u0639\u0644\u064B\u0627: \u0647\u0643\u0630\u0627 \u064A\u062A\u0639\u0644\u0645 \u062A\u0628\u064A\u0627\u0646 \u062F\u0642\u0629 \u0627\u0644\u0646\u062F\u0627\u0621\u0627\u062A.",
        "em.in.received": "\u0648\u0635\u0644 \u0627\u0644\u0646\u062F\u0627\u0621 {time}",
        "em.in.arrivedQ": "\u0643\u0645 \u0648\u0635\u0644 \u0645\u0646 {total}\u061F",
        "em.in.dec": "\u0623\u0646\u0642\u0635 \u0639\u062F\u062F \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646",
        "em.in.inc": "\u0632\u0650\u062F \u0639\u062F\u062F \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646",
        "em.in.gone": "\u0644\u0627 \u064A\u0646\u062A\u0638\u0631 \u0648\u0635\u0648\u0644\u064B\u0627",
        "em.or.title": "\u0642\u0648\u0627\u0626\u0645 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0645\u0646 \u062D\u0643\u064A\u0645",
        "em.or.sub": "\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u063A\u062F \u0627\u0644\u0645\u062D\u062C\u0648\u0632\u0629\u060C \u0648\u0642\u062F \u064A\u062D\u062A\u0627\u062C \u0628\u0639\u0636\u0647\u0627 \u0633\u0631\u064A\u0631 \u0639\u0646\u0627\u064A\u0629. \u0633\u062C\u0651\u0644 \u0643\u0645 \u0639\u0645\u0644\u064A\u0629 \u0623\u064F\u0644\u063A\u064A\u062A \u0641\u0639\u0644\u064B\u0627.",
        "em.or.recv": "\u0648\u0635\u0644\u062A {time}",
        "em.or.field": "\u0639\u062F\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 \u0645\u0646 \u0623\u0635\u0644 {total}",
        "em.or.pick": "\u0644\u0645 \u064A\u064F\u062E\u062A\u0631 \u0639\u062F\u062F \u0628\u0639\u062F.",
        "em.or.confirm|one": "\u0633\u062A\u0633\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 {n} \u0645\u0646 \u0639\u0645\u0644\u064A\u0629 \u0648\u0627\u062D\u062F\u0629",
        "em.or.confirm|two": "\u0633\u062A\u0633\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 {n} \u0645\u0646 \u0639\u0645\u0644\u064A\u062A\u064A\u0646",
        "em.or.confirm|few": "\u0633\u062A\u0633\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 {n} \u0645\u0646 {total} \u0639\u0645\u0644\u064A\u0627\u062A",
        "em.or.confirm|many": "\u0633\u062A\u0633\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 {n} \u0645\u0646 {total} \u0639\u0645\u0644\u064A\u0629",
        "em.or.confirm|other": "\u0633\u062A\u0633\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 {n} \u0645\u0646 {total} \u0639\u0645\u0644\u064A\u0629",
        "em.or.save": "\u0627\u062D\u0641\u0638",
        "em.or.why": "\u0627\u062E\u062A\u0631 \u0639\u062F\u062F \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0644\u063A\u0627\u0629 \u0623\u0648\u0644\u064B\u0627.",
        "em.or.doneAt": "\u0633\u064F\u062C\u0651\u0644 {time}",
        "em.or.fix": "\u0635\u062D\u0651\u062D \u0627\u0644\u0639\u062F\u062F",
        "em.or.fixField": "\u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0635\u062D\u064A\u062D \u0645\u0646 \u0623\u0635\u0644 {total}",
        "em.or.fixNow": "\u0627\u0644\u0645\u0633\u062C\u0651\u0644 \u0627\u0644\u0622\u0646: {n} \u0645\u0646 {total}",
        "em.or.reason": "\u0633\u0628\u0628 \u0627\u0644\u062A\u0635\u062D\u064A\u062D",
        "em.or.r.entry_error": "\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0625\u062F\u062E\u0627\u0644",
        "em.or.r.or_update": "\u062A\u062D\u062F\u064A\u062B \u0645\u0646 \u063A\u0631\u0641\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "em.or.r.late_cancel": "\u0625\u0644\u063A\u0627\u0621 \u0645\u062A\u0623\u062E\u0631",
        "em.or.fixConfirm": "\u0633\u062A\u0635\u062D\u0651\u062D \u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0645\u0646 {from} \u0625\u0644\u0649 {to} \u0645\u0646 {total} \xB7 \u0627\u0644\u0633\u0628\u0628: {reason}",
        "em.or.fixSave": "\u0627\u062D\u0641\u0638 \u0627\u0644\u062A\u0635\u062D\u064A\u062D",
        "em.or.fixWhy": "\u0627\u062E\u062A\u0631 \u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0635\u062D\u064A\u062D \u0648\u0627\u0644\u0633\u0628\u0628 \u0623\u0648\u0644\u064B\u0627.",
        "em.or.fixSame": "\u0647\u0630\u0627 \u0647\u0648 \u0627\u0644\u0639\u062F\u062F \u0627\u0644\u0645\u0633\u062C\u0651\u0644 \u0627\u0644\u0622\u0646.",
        "em.or.history": "\u0633\u062C\u0644 \u0627\u0644\u062A\u0635\u062D\u064A\u062D\u0627\u062A",
        "em.or.histRow": "{time} \xB7 \u0645\u0646 {from} \u0625\u0644\u0649 {to} \xB7 {reason}",
        "em.or.none": "\u0644\u0627 \u0642\u0648\u0627\u0626\u0645 \u0639\u0645\u0644\u064A\u0627\u062A \u0628\u0639\u062F.",
        "ap.none": "\u0644\u0627 \u0634\u064A\u0621 \u0628\u0639\u062F.",
        "ap.what": "\u0627\u0644\u0628\u0646\u062F",
        "ap.value": "\u0627\u0644\u0642\u064A\u0645\u0629",
        "ap.was": "\u0627\u0644\u0645\u0637\u0628\u064E\u0651\u0642 \u0627\u0644\u0622\u0646 {v}",
        "ap.atMin": "\u0647\u0630\u0627 \u0623\u0642\u0644 \u062D\u062F \u0645\u0633\u0645\u0648\u062D.",
        "ap.atMax": "\u0647\u0630\u0627 \u0623\u0639\u0644\u0649 \u062D\u062F \u0645\u0633\u0645\u0648\u062D.",
        "ap.viewOnly": "\u0647\u0630\u0627 \u0627\u0644\u062F\u0648\u0631 \u064A\u0637\u0651\u0644\u0639 \u0641\u0642\u0637\u060C \u0648\u0644\u0627 \u064A\u063A\u064A\u0651\u0631.",
        "ap.thisHospital": "\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "ap.un.now": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0622\u0646: {shift} \xB7 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644 {nurses} \xB7 {beds} \u0645\u063A\u0637\u0627\u0629",
        "ap.un.settings": "\u0627\u0644\u0633\u0639\u0629 \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644",
        "ap.un.draft": "\u062A\u063A\u064A\u064A\u0631 \u0644\u0645 \u064A\u064F\u0637\u0628\u064E\u0651\u0642 \u0628\u0639\u062F: \u0631\u0627\u062C\u0639 \u0623\u062B\u0631\u0647 \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A\u060C \u062B\u0645 \u0637\u0628\u0651\u0642\u0647.",
        "ap.un.applied": "\u0647\u0630\u0647 \u0627\u0644\u0642\u064A\u0645 \u0627\u0644\u0645\u0637\u0628\u064E\u0651\u0642\u0629 \u0627\u0644\u0622\u0646. \u063A\u064A\u0651\u0631 \u0623\u064A \u0642\u064A\u0645\u0629 \u0644\u062A\u0631\u0649 \u0623\u062B\u0631\u0647\u0627 \u0642\u0628\u0644 \u0627\u0644\u062A\u0637\u0628\u064A\u0642.",
        "ap.un.less.capacity": "\u0623\u0646\u0642\u0635 \u0627\u0644\u0633\u0639\u0629 \u0633\u0631\u064A\u0631\u064B\u0627",
        "ap.un.more.capacity": "\u0632\u0650\u062F \u0627\u0644\u0633\u0639\u0629 \u0633\u0631\u064A\u0631\u064B\u0627",
        "ap.un.less.ratio": "\u0623\u0646\u0642\u0635 \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636",
        "ap.un.more.ratio": "\u0632\u0650\u062F \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636",
        "ap.un.less.rosterDay": "\u0623\u0646\u0642\u0635 \u0645\u0645\u0631\u0636\u064A \u062C\u062F\u0648\u0644 07:00",
        "ap.un.more.rosterDay": "\u0632\u0650\u062F \u0645\u0645\u0631\u0636\u064A \u062C\u062F\u0648\u0644 07:00",
        "ap.un.less.rosterEve": "\u0623\u0646\u0642\u0635 \u0645\u0645\u0631\u0636\u064A \u062C\u062F\u0648\u0644 15:00",
        "ap.un.more.rosterEve": "\u0632\u0650\u062F \u0645\u0645\u0631\u0636\u064A \u062C\u062F\u0648\u0644 15:00",
        "ap.un.less.rosterNight": "\u0623\u0646\u0642\u0635 \u0645\u0645\u0631\u0636\u064A \u062C\u062F\u0648\u0644 23:00",
        "ap.un.more.rosterNight": "\u0632\u0650\u062F \u0645\u0645\u0631\u0636\u064A \u062C\u062F\u0648\u0644 23:00",
        "ap.un.isDefault": "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A \u0647\u064A \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629 \u0623\u0635\u0644\u064B\u0627.",
        "ap.un.effect": "\u0623\u062B\u0631 \u0627\u0644\u062A\u063A\u064A\u064A\u0631 \u0639\u0644\u0649 \u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629 (\u0645\u0639\u0627\u064A\u0646\u0629\u060C \u0644\u0645 \u064A\u064F\u0637\u0628\u064E\u0651\u0642)",
        "ap.un.shifts": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u0642\u0627\u062F\u0645\u0629 \u0628\u062A\u0648\u0627\u0631\u064A\u062E\u0647\u0627",
        "ap.un.effectNote": "\u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F \u0627\u0644\u062A\u063A\u064A\u064A\u0631\u060C \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0646\u0641\u0633\u0647\u0627.",
        "ap.un.changes|zero": "\u0644\u0627 \u062A\u062A\u063A\u064A\u0651\u0631 \u0623\u064A \u0645\u0646\u0627\u0648\u0628\u0629 \u0645\u0646 {total}. \u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F.",
        "ap.un.changes|one": "\u062A\u062A\u063A\u064A\u0651\u0631 \u0645\u0646\u0627\u0648\u0628\u0629 \u0648\u0627\u062D\u062F\u0629 \u0645\u0646 {total}. \u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F.",
        "ap.un.changes|two": "\u062A\u062A\u063A\u064A\u0651\u0631 \u0645\u0646\u0627\u0648\u0628\u062A\u0627\u0646 \u0645\u0646 {total}. \u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F.",
        "ap.un.changes|few": "\u062A\u062A\u063A\u064A\u0651\u0631 {n} \u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0645\u0646 {total}. \u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F.",
        "ap.un.changes|many": "\u062A\u062A\u063A\u064A\u0651\u0631 {n} \u0645\u0646\u0627\u0648\u0628\u0629 \u0645\u0646 {total}. \u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F.",
        "ap.un.changes|other": "\u062A\u062A\u063A\u064A\u0651\u0631 {n} \u0645\u0646\u0627\u0648\u0628\u0629 \u0645\u0646 {total}. \u0643\u0644 \u0642\u064A\u0645\u0629: \u0642\u0628\u0644 \u2190 \u0628\u0639\u062F.",
        "ap.un.shiftsNote": "\u0627\u0644\u062C\u062F\u0648\u0644 \u0648\u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0645\u063A\u0637\u0627\u0629 \u0648\u0627\u0644\u062D\u0627\u062C\u0629 \u0648\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0643\u0645\u0627 \u0647\u064A \u0627\u0644\u0622\u0646.",
        "ap.un.noPreview": "\u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646.",
        "ap.un.loading": "\u064A\u062D\u0633\u0628 \u0627\u0644\u0623\u062B\u0631 \u0639\u0644\u0649 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A\u2026",
        "ap.un.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "ap.un.roster": "\u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644",
        "ap.un.staffed": "\u0623\u0633\u0631\u0651\u0629 \u0645\u063A\u0637\u0627\u0629",
        "ap.un.need": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637",
        "ap.un.risk": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "ap.un.apply": "\u0637\u0628\u0651\u0642 \u0627\u0644\u062A\u063A\u064A\u064A\u0631",
        "ap.un.undo": "\u062A\u0631\u0627\u062C\u0639",
        "ap.un.fix": "\u0639\u062F\u0651\u0644 \u0627\u0644\u0642\u064A\u0645 \u0623\u0648\u0644\u064B\u0627: \u0627\u0644\u062E\u0627\u062F\u0645 \u0644\u0627 \u064A\u0642\u0628\u0644 \u0647\u0630\u0627 \u0627\u0644\u062A\u063A\u064A\u064A\u0631.",
        "ap.pl.level": "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637",
        "ap.pl.levelSub": "\u0643\u0645 \u0644\u064A\u0644\u0629 \u0645\u0646 \u0627\u0644\u0644\u064A\u0627\u0644\u064A \u0627\u0644\u0645\u062D\u062A\u0645\u0644\u0629 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0641\u064A\u0647\u0627 \u0627\u0644\u062E\u0637\u0629. \u0645\u0633\u062A\u0648\u0649 \u0623\u0639\u0644\u0649 \u064A\u0639\u0646\u064A \u0645\u0645\u0631\u0636\u064A\u0646 \u0623\u0643\u062B\u0631 \u0639\u0644\u0649 \u0627\u0644\u062C\u062F\u0648\u0644.",
        "ap.pl.choose": "\u0627\u062E\u062A\u0631 \u0627\u0644\u0645\u0633\u062A\u0648\u0649",
        "ap.pl.current": "\u0627\u0644\u062D\u0627\u0644\u064A",
        "ap.pl.p75": "\u062E\u0637\u0629 \u0628\u062A\u0643\u0641\u064A \u0641\u064A 3 \u0645\u0646 \u0643\u0644 4 \u0644\u064A\u0627\u0644\u064A \u0645\u062D\u062A\u0645\u0644\u0629",
        "ap.pl.p80": "\u062E\u0637\u0629 \u0628\u062A\u0643\u0641\u064A \u0641\u064A 8 \u0645\u0646 \u0643\u0644 10 \u0644\u064A\u0627\u0644\u064A \u0645\u062D\u062A\u0645\u0644\u0629",
        "ap.pl.p90": "\u062E\u0637\u0629 \u0628\u062A\u0643\u0641\u064A \u0641\u064A 9 \u0645\u0646 \u0643\u0644 10 \u0644\u064A\u0627\u0644\u064A \u0645\u062D\u062A\u0645\u0644\u0629",
        "ap.pl.same": "\u0627\u0644\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u0645\u0637\u0628\u064E\u0651\u0642 \u0627\u0644\u0622\u0646",
        "ap.pl.changes|zero": "\u0644\u0627 \u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A \u0623\u064A \u0645\u0646\u0627\u0648\u0628\u0629",
        "ap.pl.changes|one": "\u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A \u0645\u0646\u0627\u0648\u0628\u0629 \u0648\u0627\u062D\u062F\u0629 \u0645\u0646 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639",
        "ap.pl.changes|two": "\u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A \u0645\u0646\u0627\u0648\u0628\u062A\u064A\u0646 \u0645\u0646 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639",
        "ap.pl.changes|few": "\u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A {n} \u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0645\u0646 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639",
        "ap.pl.changes|many": "\u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A {n} \u0645\u0646\u0627\u0648\u0628\u0629 \u0645\u0646 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639",
        "ap.pl.changes|other": "\u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A {n} \u0645\u0646\u0627\u0648\u0628\u0629 \u0645\u0646 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639",
        "ap.pl.noChange": "\u0644\u0627 \u064A\u063A\u064A\u0651\u0631 \u0627\u0644\u062D\u0627\u062C\u0629 \u0641\u064A \u0623\u064A \u0645\u0646\u0627\u0648\u0628\u0629",
        "ap.pl.noPreview": "\u0627\u0644\u0645\u0639\u0627\u064A\u0646\u0629 \u063A\u064A\u0631 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646",
        "ap.pl.save": "\u0627\u062D\u0641\u0638 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 {level}",
        "ap.pl.alerts": "\u0639\u062A\u0628\u0627\u062A \u0627\u0644\u062A\u0646\u0628\u064A\u0647",
        "ap.pl.policy": "\u062A\u064F\u0646\u0628\u064E\u0651\u0647 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0639\u0646\u062F\u0645\u0627 \u064A\u0628\u0644\u063A \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 {warn}% \u0641\u064A \u0623\u064A \u0645\u0646\u0627\u0648\u0628\u0629 \u062E\u0644\u0627\u0644 72 \u0633\u0627\u0639\u0629\u060C \u0648\u062A\u0646\u0628\u064A\u0647\u064B\u0627 \u0639\u0627\u062C\u0644\u064B\u0627 \u0639\u0646\u062F {urgent}%.",
        "ap.pl.less.warn": "\u0627\u062E\u0641\u0636 \u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 5 \u0646\u0642\u0627\u0637",
        "ap.pl.more.warn": "\u0627\u0631\u0641\u0639 \u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 5 \u0646\u0642\u0627\u0637",
        "ap.pl.less.urgent": "\u0627\u062E\u0641\u0636 \u0627\u0644\u0639\u062A\u0628\u0629 \u0627\u0644\u0639\u0627\u062C\u0644\u0629 5 \u0646\u0642\u0627\u0637",
        "ap.pl.more.urgent": "\u0627\u0631\u0641\u0639 \u0627\u0644\u0639\u062A\u0628\u0629 \u0627\u0644\u0639\u0627\u062C\u0644\u0629 5 \u0646\u0642\u0627\u0637",
        "ap.pl.saveTh": "\u0627\u062D\u0641\u0638 \u0627\u0644\u0639\u062A\u0628\u0627\u062A",
        "ap.us.session": "\u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0648\u0647\u0645\u064A\u0629 (\u0623\u0631\u0642\u0627\u0645 \u0628\u0644\u0627 \u0623\u0633\u0645\u0627\u0621). \u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062F\u0648\u0631 \u0648\u0627\u0644\u062A\u0639\u0637\u064A\u0644 \u064A\u0633\u0631\u064A\u0627\u0646 \u0639\u0644\u0649 \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637\u060C \u0648\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0636\u0628\u0637 \u062A\u0631\u062C\u0639\u0647\u0645\u0627 \u0643\u0645\u0627 \u0643\u0627\u0646\u0627.",
        "ap.us.search": "\u0627\u0628\u062D\u062B \u0628\u0631\u0642\u0645 \u0627\u0644\u062D\u0633\u0627\u0628 \u0623\u0648 \u0627\u0644\u062F\u0648\u0631",
        "ap.us.status": "\u0627\u0644\u062D\u0627\u0644\u0629",
        "ap.us.show.all": "\u0627\u0644\u0643\u0644",
        "ap.us.show.active": "\u0627\u0644\u0641\u0639\u0651\u0627\u0644\u0629",
        "ap.us.show.inactive": "\u0627\u0644\u0645\u0639\u0637\u0651\u0644\u0629",
        "ap.us.notYet": "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u062D\u0633\u0627\u0628\u0627\u062A \u0644\u0645 \u062A\u0635\u0644 \u0645\u0646 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0639\u062F.",
        "ap.us.count": "\u064A\u0638\u0647\u0631 {n} \u0645\u0646 {total}",
        "ap.us.id": "\u0627\u0644\u062D\u0633\u0627\u0628",
        "ap.us.role": "\u0627\u0644\u062F\u0648\u0631",
        "ap.us.hospital": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "ap.us.statusCol": "\u0627\u0644\u062D\u0627\u0644\u0629",
        "ap.us.change": "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u062F\u0648\u0631",
        "ap.us.access": "\u0627\u0644\u062A\u0641\u0639\u064A\u0644",
        "ap.us.roleOf": "\u0627\u0644\u062F\u0648\u0631 \u0627\u0644\u062C\u062F\u064A\u062F \u0644\u0644\u062D\u0633\u0627\u0628 {id}",
        "ap.us.apply": "\u063A\u064A\u0651\u0631",
        "ap.us.pickFirst": "\u0627\u062E\u062A\u0631 \u062F\u0648\u0631\u064B\u0627 \u0645\u062E\u062A\u0644\u0641\u064B\u0627 \u0623\u0648\u0644\u064B\u0627.",
        "ap.us.changed": "\u0645\u0639\u062F\u0651\u0644 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629",
        "ap.us.noMatch": "\u0644\u0627 \u062D\u0633\u0627\u0628 \u064A\u0637\u0627\u0628\u0642 \u0627\u0644\u0628\u062D\u062B.",
        "ap.us.none": "\u0644\u0627 \u062D\u0633\u0627\u0628\u0627\u062A.",
        "ap.us.matrix": "\u0645\u0635\u0641\u0648\u0641\u0629 \u0627\u0644\u0635\u0644\u0627\u062D\u064A\u0627\u062A",
        "ap.us.matrixNote": "\u0645\u0627 \u064A\u0642\u062F\u0631 \u0643\u0644 \u062F\u0648\u0631 \u064A\u0639\u0645\u0644\u0647 \u0641\u064A \u0643\u0644 \u0635\u0641\u062D\u0629\u060C \u0643\u0645\u0627 \u064A\u0637\u0628\u0651\u0642\u0647 \u0627\u0644\u062E\u0627\u062F\u0645 \u0639\u0644\u0649 \u0643\u0644 \u0637\u0644\u0628.",
        "ap.us.active": "\u0641\u0639\u0651\u0627\u0644",
        "ap.us.inactive": "\u0645\u0639\u0637\u0651\u0644",
        "ap.us.deactivate": "\u0639\u0637\u0651\u0644 \u0627\u0644\u062D\u0633\u0627\u0628",
        "ap.us.activate": "\u0641\u0639\u0651\u0644 \u0627\u0644\u062D\u0633\u0627\u0628",
        "ap.h.states": "\u062D\u0627\u0644\u0629 \u0627\u0644\u0646\u0638\u0627\u0645 \u0627\u0644\u0622\u0646",
        "ap.h.notYet": "\u0628\u064A\u0627\u0646\u0627\u062A \u0627\u0644\u0635\u062D\u0629 \u0644\u0645 \u062A\u0635\u0644 \u0645\u0646 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0639\u062F.",
        "ap.h.svc.ok": "\u0627\u0644\u062E\u062F\u0645\u0629 \u062A\u0639\u0645\u0644",
        "ap.h.svc.bad": "\u0627\u0644\u062E\u062F\u0645\u0629 \u0644\u0627 \u062A\u0639\u0645\u0644",
        "ap.h.svc.okD": "\u0627\u0644\u062E\u0627\u062F\u0645 \u064A\u0631\u062F \u0639\u0644\u0649 \u0627\u0644\u0637\u0644\u0628\u0627\u062A",
        "ap.h.svc.badD": "\u0627\u0644\u062E\u0627\u062F\u0645 \u0644\u0627 \u064A\u0631\u062F \u0643\u0645\u0627 \u064A\u062C\u0628",
        "ap.h.data.ok": "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u062D\u062F\u064A\u062B\u0629",
        "ap.h.data.bad": "\u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A \u0644\u064A\u0633\u062A \u062D\u062F\u064A\u062B\u0629",
        "ap.h.data.at": "\u0622\u062E\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0635\u0644\u062A: {t}",
        "ap.h.data.none": "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u062A\u0635\u0644\u060C \u0648\u0644\u0645 \u062A\u0635\u0644 \u0631\u0633\u0627\u0626\u0644 \u0628\u0639\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629\u061B \u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0645\u0646 \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648.",
        "ap.h.eng.ok": "\u0627\u0644\u0645\u062D\u0631\u0643 \u0635\u0627\u0644\u062D \u0644\u0625\u0646\u062A\u0627\u062C \u062A\u0648\u0642\u0639",
        "ap.h.eng.bad": "\u0627\u0644\u0645\u062D\u0631\u0643 \u063A\u064A\u0631 \u0635\u0627\u0644\u062D \u0644\u0625\u0646\u062A\u0627\u062C \u062A\u0648\u0642\u0639",
        "ap.h.eng.d": "\u0622\u062E\u0631 \u062A\u0634\u063A\u064A\u0644: {ms} \xB7 {n} \u0645\u0633\u062A\u0642\u0628\u0644",
        "ap.h.eng.none": "\u0644\u0627 \u062A\u0634\u063A\u064A\u0644 \u0635\u0627\u0644\u062D \u0627\u0644\u0622\u0646: \u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639 \u0623\u0648 \u0644\u0645 \u064A\u0628\u062F\u0623.",
        "ap.h.ok": "\u0633\u0644\u064A\u0645",
        "ap.h.down": "\u0645\u062A\u0648\u0642\u0641",
        "ap.h.stale": "\u0642\u062F\u064A\u0645\u0629",
        "ap.h.info": "\u0627\u0644\u0625\u0635\u062F\u0627\u0631\u0627\u062A \u0648\u0627\u0644\u0623\u0648\u0642\u0627\u062A",
        "ap.h.ms": "\u0645\u062F\u0629 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u062D\u0631\u0643 (\u0645\u0642\u0627\u0633\u0629)",
        "ap.h.futures": "\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0641\u064A \u0643\u0644 \u062A\u0634\u063A\u064A\u0644",
        "ap.h.app": "\u0646\u0633\u062E\u0629 \u0627\u0644\u062A\u0637\u0628\u064A\u0642",
        "ap.h.model": "\u0646\u0633\u062E\u0629 \u0627\u0644\u0646\u0645\u0648\u0630\u062C",
        "ap.h.engineAt": "\u0622\u062E\u0631 \u062A\u0634\u063A\u064A\u0644 \u0644\u0644\u0645\u062D\u0631\u0643",
        "ap.h.dataAt": "\u0622\u062E\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0635\u0644\u062A",
        "ap.h.mode": "\u0627\u0644\u0648\u0636\u0639",
        "ap.h.sim": "\u0645\u062D\u0627\u0643\u0627\u0629: \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u0631\u0636\u0649 \u0648\u0647\u0645\u064A\u0648\u0646",
        "ap.h.check": "\u0622\u062E\u0631 \u0641\u062D\u0635",
        "ap.h.noCheck": "\u0644\u0627 \u0641\u062D\u0635 \u0645\u0633\u062C\u0651\u0644 \u0644\u0647\u0630\u0627 \u0627\u0644\u0628\u0646\u0627\u0621 \u0628\u0639\u062F.",
        "ap.h.failN|zero": "\u0644\u0627 \u0627\u062E\u062A\u0628\u0627\u0631 \u0641\u0627\u0634\u0644",
        "ap.h.failN|one": "\u0627\u062E\u062A\u0628\u0627\u0631 \u0648\u0627\u062D\u062F \u0641\u0627\u0634\u0644",
        "ap.h.failN|two": "\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u0646 \u0641\u0627\u0634\u0644\u0627\u0646",
        "ap.h.failN|few": "{n} \u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u0641\u0627\u0634\u0644\u0629",
        "ap.h.failN|many": "{n} \u0627\u062E\u062A\u0628\u0627\u0631\u064B\u0627 \u0641\u0627\u0634\u0644\u064B\u0627",
        "ap.h.failN|other": "{n} \u0627\u062E\u062A\u0628\u0627\u0631 \u0641\u0627\u0634\u0644",
        "ap.h.allPass": "\u0643\u0644\u0647\u0627 \u0646\u0627\u062C\u062D\u0629",
        "ap.h.passOf": "{pass} \u0645\u0646 {tests} \u0627\u062E\u062A\u0628\u0627\u0631\u064B\u0627 \u0646\u0627\u062C\u062D\u0629",
        "ap.h.checkAt": "\u0627\u0644\u062A\u0627\u0631\u064A\u062E \u0648\u0627\u0644\u0648\u0642\u062A",
        "ap.h.build": "\u0631\u0642\u0645 \u0627\u0644\u0628\u0646\u0627\u0621",
        "ap.h.result": "\u0627\u0644\u0646\u062A\u064A\u062C\u0629",
        "ap.h.report": "\u0627\u0641\u062A\u062D \u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A",
        "ap.h.noReport": "\u062A\u0642\u0631\u064A\u0631 \u0627\u0644\u0627\u062E\u062A\u0628\u0627\u0631\u0627\u062A \u063A\u064A\u0631 \u0645\u062A\u0648\u0641\u0631 \u0644\u0647\u0630\u0627 \u0627\u0644\u0628\u0646\u0627\u0621.",
        "ap.h.runs": "\u0622\u062E\u0631 \u062A\u0634\u063A\u064A\u0644\u0627\u062A \u0627\u0644\u0645\u062D\u0631\u0643",
        "ap.h.runsSub": "\u0643\u0644 \u062A\u0634\u063A\u064A\u0644 \u0628\u0648\u0642\u062A\u0647 \u0627\u0644\u062D\u0642\u064A\u0642\u064A \u0648\u0633\u0628\u0628\u0647 \u0648\u0645\u062F\u062A\u0647 \u0627\u0644\u0645\u0642\u0627\u0633\u0629\u060C \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u062A\u062F\u0642\u064A\u0642.",
        "ap.h.runAt": "\u0627\u0644\u0648\u0642\u062A",
        "ap.h.runWhy": "\u0627\u0644\u0633\u0628\u0628",
        "ap.h.noRuns": "\u0644\u0627 \u062A\u0634\u063A\u064A\u0644\u0627\u062A \u0645\u0633\u062C\u0651\u0644\u0629 \u0628\u0639\u062F.",
        "ap.why.start": "\u0628\u062F\u0621 \u0627\u0644\u062A\u0634\u063A\u064A\u0644",
        "ap.why.prealert": "\u0646\u062F\u0627\u0621 \u0625\u0633\u0639\u0627\u0641",
        "ap.why.prealert_cancel": "\u0625\u0644\u063A\u0627\u0621 \u0646\u062F\u0627\u0621",
        "ap.why.prealert_update": "\u062A\u062D\u062F\u064A\u062B \u0646\u062F\u0627\u0621",
        "ap.why.orlist": "\u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.why.census": "\u062A\u062D\u062F\u064A\u062B \u0625\u0634\u063A\u0627\u0644",
        "ap.why.settings": "\u062A\u063A\u064A\u064A\u0631 \u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
        "ap.why.reconcile": "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646",
        "ap.why.or_reconcile": "\u062A\u0633\u062C\u064A\u0644 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.why.or_correct": "\u062A\u0635\u062D\u064A\u062D \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.why.transfer": "\u0646\u0642\u0644 \u0645\u0631\u064A\u0636",
        "ap.why.approve": "\u0645\u0648\u0627\u0641\u0642\u0629 \u0639\u0644\u0649 \u0645\u0645\u0631\u0636",
        "ap.why.confirm": "\u062A\u0623\u0643\u064A\u062F \u062A\u0643\u0644\u064A\u0641 \u0645\u0645\u0631\u0636",
        "ap.why.reconnect": "\u0639\u0648\u062F\u0629 \u062E\u0637 \u062D\u0643\u064A\u0645",
        "ap.why.reset": "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0636\u0628\u0637",
        "ap.as.note": "\u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u062A\u064A \u064A\u0628\u0646\u064A \u0639\u0644\u064A\u0647\u0627 \u062A\u0628\u064A\u0627\u0646 \u062A\u0648\u0642\u0639\u0647\u060C \u0628\u0623\u0633\u0645\u0627\u0621 \u0645\u0641\u0647\u0648\u0645\u0629 \u0648\u0645\u0635\u062F\u0631 \u0643\u0644 \u0645\u0646\u0647\u0627. \u0647\u0630\u0647 \u0627\u0644\u0642\u064A\u0645 \u0627\u0644\u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629 \u0644\u0644\u0639\u0631\u0636\u061B \u062A\u0639\u062F\u064A\u0644\u0627\u062A \u0623\u062F\u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u062A\u0633\u0631\u064A \u0639\u0644\u0649 \u062C\u0644\u0633\u062A\u0647 \u0641\u0642\u0637.",
        "ap.as.title": "\u0627\u0644\u0645\u0639\u0627\u0645\u0644\u0627\u062A \u0648\u0645\u0635\u0627\u062F\u0631\u0647\u0627",
        "ap.as.filter": "\u0646\u0648\u0639 \u0627\u0644\u0645\u0635\u062F\u0631",
        "ap.as.type": "\u0646\u0648\u0639 \u0627\u0644\u0645\u0635\u062F\u0631",
        "ap.as.type.all": "\u0627\u0644\u0643\u0644",
        "ap.as.type.sci": "\u0639\u0644\u0645\u064A",
        "ap.as.type.team": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642",
        "ap.as.type.hosp": "\u0625\u0639\u062F\u0627\u062F \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "ap.as.def.sci": "\u0645\u0646 \u0645\u0635\u062F\u0631 \u0645\u0646\u0634\u0648\u0631: \u062F\u0631\u0627\u0633\u0629 \u0623\u0648 \u0645\u0639\u064A\u0627\u0631.",
        "ap.as.def.team": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0645\u0646 \u0641\u0631\u064A\u0642 \u062A\u0628\u064A\u0627\u0646 \u0644\u0644\u0639\u0631\u0636\u061B \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.as.def.hosp": "\u064A\u0636\u0628\u0637\u0647 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649: \u0623\u062F\u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0645\u0646 \u0635\u0641\u062D\u062A\u064A \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644\u060C \u0648\u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A.",
        "ap.as.notYet": "\u0627\u0644\u0645\u0639\u0627\u0645\u0644\u0627\u062A \u0644\u0645 \u062A\u0635\u0644 \u0645\u0646 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0639\u062F.",
        "ap.prm.capacity": "\u0639\u062F\u062F \u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0639\u0646\u0627\u064A\u0629",
        "ap.prm.ratio": "\u0639\u062F\u062F \u0627\u0644\u0645\u0631\u0636\u0649 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636",
        "ap.prm.rosterDay": "\u0645\u0645\u0631\u0636\u0648 \u062C\u062F\u0648\u0644 \u0627\u0644\u0635\u0628\u0627\u062D (07:00)",
        "ap.prm.rosterEve": "\u0645\u0645\u0631\u0636\u0648 \u062C\u062F\u0648\u0644 \u0627\u0644\u0645\u0633\u0627\u0621 (15:00)",
        "ap.prm.rosterNight": "\u0645\u0645\u0631\u0636\u0648 \u062C\u062F\u0648\u0644 \u0627\u0644\u0644\u064A\u0644 (23:00)",
        "ap.prm.census": "\u0645\u0631\u0636\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0641\u064A \u0628\u062F\u0627\u064A\u0629 \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648",
        "ap.prm.admitsPerDay": "\u0627\u0644\u062F\u062E\u0648\u0644\u0627\u062A \u0627\u0644\u0639\u0627\u062F\u064A\u0629 \u0644\u0644\u0639\u0646\u0627\u064A\u0629 \u0641\u064A \u0627\u0644\u064A\u0648\u0645",
        "ap.prm.meanLosDays": "\u0645\u062A\u0648\u0633\u0637 \u0645\u062F\u0629 \u0627\u0644\u0628\u0642\u0627\u0621 \u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629 (\u0623\u064A\u0627\u0645)",
        "ap.prm.priorA": "\u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0627\u0644\u0645\u0628\u062F\u0626\u064A: \u0645\u0646 \u0648\u0635\u0644\u0648\u0627",
        "ap.prm.priorB": "\u062A\u0642\u062F\u064A\u0631 \u0627\u0644\u0648\u0635\u0648\u0644 \u0627\u0644\u0645\u0628\u062F\u0626\u064A: \u0645\u0646 \u0644\u0645 \u064A\u0635\u0644\u0648\u0627",
        "ap.prm.qRed": "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0644\u0645\u0635\u0627\u0628 \u0623\u062D\u0645\u0631",
        "ap.prm.qYellow": "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0644\u0645\u0635\u0627\u0628 \u0623\u0635\u0641\u0631",
        "ap.prm.qGreen": "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0644\u0645\u0635\u0627\u0628 \u0623\u062E\u0636\u0631",
        "ap.prm.edDelayMinH": "\u0623\u0642\u0635\u0631 \u0648\u0642\u062A \u0645\u0646 \u0627\u0644\u0637\u0648\u0627\u0631\u0626 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 (\u0633\u0627\u0639\u0627\u062A)",
        "ap.prm.edDelayMaxH": "\u0623\u0637\u0648\u0644 \u0648\u0642\u062A \u0645\u0646 \u0627\u0644\u0637\u0648\u0627\u0631\u0626 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 (\u0633\u0627\u0639\u0627\u062A)",
        "ap.prm.level": "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637",
        "ap.prm.futures": "\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u0645\u062D\u0633\u0648\u0628\u0629 \u0641\u064A \u0643\u0644 \u062A\u062D\u062F\u064A\u062B",
        "ap.prm.seed": "\u0627\u0644\u0628\u0630\u0631\u0629 \u0627\u0644\u0639\u0634\u0648\u0627\u0626\u064A\u0629",
        "ap.prm.orCancelA": "\u062A\u0642\u062F\u064A\u0631 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0628\u062F\u0626\u064A: \u0623\u064F\u0644\u063A\u064A\u062A",
        "ap.prm.orCancelB": "\u062A\u0642\u062F\u064A\u0631 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u0628\u062F\u0626\u064A: \u0644\u0645 \u062A\u064F\u0644\u063A\u064E",
        "ap.prm.qCardiac": "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0639\u062F \u0639\u0645\u0644\u064A\u0629 \u0642\u0644\u0628",
        "ap.prm.qNeuro": "\u0627\u062D\u062A\u0645\u0627\u0644 \u062F\u062E\u0648\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0639\u062F \u0639\u0645\u0644\u064A\u0629 \u062F\u0645\u0627\u063A",
        "ap.prm.networkFutures": "\u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649 \u0641\u064A \u0627\u0644\u0634\u0628\u0643\u0629",
        "ap.psrc.capacity": "\u0639\u0646\u0627\u064A\u0629 \u0645\u062D\u0627\u0643\u0627\u0629 \u0628\u0639\u0634\u0631\u064A\u0646 \u0633\u0631\u064A\u0631\u064B\u0627\u060C \u0643\u0645\u0627 \u0641\u064A \u0627\u0644\u0639\u0631\u0636.",
        "ap.psrc.ratio": "\u0627\u0644\u0645\u062C\u0644\u0633 \u0627\u0644\u062A\u0645\u0631\u064A\u0636\u064A \u0627\u0644\u0623\u0631\u062F\u0646\u064A 2008: \u0645\u0631\u064A\u0636\u0627\u0646 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636 \u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629.",
        "ap.psrc.rosterDay": "\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644 (9 / 8 / 8). \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u0623\u062A\u064A \u0645\u0646 \u062C\u062F\u0648\u0644 \u0627\u0644\u0648\u062D\u062F\u0629.",
        "ap.psrc.rosterEve": "\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u0623\u062A\u064A \u0645\u0646 \u062C\u062F\u0648\u0644 \u0627\u0644\u0648\u062D\u062F\u0629.",
        "ap.psrc.rosterNight": "\u062C\u062F\u0648\u0644 \u0645\u062B\u0627\u0644. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u0623\u062A\u064A \u0645\u0646 \u062C\u062F\u0648\u0644 \u0627\u0644\u0648\u062D\u062F\u0629.",
        "ap.psrc.census": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0633\u064A\u0646\u0627\u0631\u064A\u0648 \u0627\u0644\u0639\u0631\u0636. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u0623\u062A\u064A \u0645\u0646 \u062E\u0637 \u062D\u0643\u064A\u0645.",
        "ap.psrc.admitsPerDay": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642 \u0644\u0644\u0639\u0631\u0636. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.meanLosDays": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642 \u0644\u0644\u0639\u0631\u0636. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.priorA": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642: Beta(8, 2)\u060C \u0623\u064A \u064A\u0635\u0644 80% \u0645\u0646 \u0627\u0644\u0645\u064F\u0628\u0644\u064E\u0651\u063A \u0639\u0646\u0647\u0645 \u0642\u0628\u0644 \u0623\u064A \u062A\u0639\u0644\u0645.",
        "ap.psrc.priorB": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642\u060C \u0645\u0639 \u0627\u0644\u0645\u0639\u0627\u0645\u0644 \u0627\u0644\u0630\u064A \u0642\u0628\u0644\u0647.",
        "ap.psrc.qRed": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.qYellow": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.qGreen": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.edDelayMinH": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.edDelayMaxH": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.level": "P80 \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u064B\u0627\u060C \u0648\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u064A\u062E\u062A\u0627\u0631 \u0645\u0633\u062A\u0648\u0627\u0647.",
        "ap.psrc.futures": "2,000 \u0645\u0633\u062A\u0642\u0628\u0644 \u0641\u064A \u0643\u0644 \u062A\u062D\u062F\u064A\u062B\u060C \u0643\u0645\u0627 \u0641\u064A \u0627\u0644\u0639\u0631\u0636.",
        "ap.psrc.seed": "\u0631\u0642\u0645 \u062B\u0627\u0628\u062A \u062D\u062A\u0649 \u062A\u0639\u0637\u064A \u0627\u0644\u0645\u062F\u062E\u0644\u0627\u062A \u0646\u0641\u0633\u0647\u0627 \u0627\u0644\u0646\u062A\u064A\u062C\u0629 \u0646\u0641\u0633\u0647\u0627.",
        "ap.psrc.orCancelA": "\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u062C\u0627\u0645\u0639\u0629 \u0627\u0644\u0623\u0631\u062F\u0646\u064A\u0629 2012\u20132016: \u0623\u064F\u0644\u063A\u064A\u062A 9.3% \u0645\u0646 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629 (PMID 28835881). \u0642\u0648\u0629 \u0627\u0644\u062A\u0642\u062F\u064A\u0631 (10) \u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642.",
        "ap.psrc.orCancelB": "Beta(0.93, 9.07): \u0645\u062A\u0648\u0633\u0637\u0647 9.3% \u0645\u0646 \u0627\u0644\u0645\u0635\u062F\u0631 \u0646\u0641\u0633\u0647.",
        "ap.psrc.qCardiac": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642: \u0645\u0639\u0638\u0645 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0642\u0644\u0628 \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629 \u062A\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0639\u062F\u0647\u0627. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.qNeuro": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0627\u0644\u0641\u0631\u064A\u0642: \u0643\u062B\u064A\u0631 \u0645\u0646 \u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u062F\u0645\u0627\u063A \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629 \u062A\u0646\u062A\u0642\u0644 \u0625\u0644\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0628\u0639\u062F\u0647\u0627\u060C \u0644\u0627 \u0643\u0644\u0647\u0627. \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u064A\u064F\u0642\u0627\u0633 \u0645\u0646 \u0633\u062C\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649.",
        "ap.psrc.networkFutures": "600 \u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649 \u062D\u062A\u0649 \u064A\u0628\u0642\u0649 \u0643\u0644 \u062A\u062D\u062F\u064A\u062B \u0633\u0631\u064A\u0639\u064B\u0627\u061B \u0647\u0630\u0647 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u062A\u0628\u0642\u0649 \u0639\u0644\u0649 2,000.",
        "ap.au.system": "\u0627\u0644\u0646\u0638\u0627\u0645",
        "ap.au.platform": "\u0627\u0644\u0645\u0646\u0635\u0629",
        "ap.au.title": "\u0645\u0627 \u062D\u062F\u062B\u060C \u0627\u0644\u0623\u062D\u062F\u062B \u0623\u0648\u0644\u064B\u0627",
        "ap.au.sub": "\u0643\u0644 \u0625\u062C\u0631\u0627\u0621 \u0628\u0627\u0644\u062F\u0648\u0631 \u0627\u0644\u0630\u064A \u0642\u0627\u0645 \u0628\u0647 \u0648\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0627\u0644\u0648\u0642\u062A \u0627\u0644\u062D\u0642\u064A\u0642\u064A. \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0639\u0646\u062F \u0627\u0644\u0641\u062A\u062D.",
        "ap.au.subOne": "\u0625\u062C\u0631\u0627\u0621\u0627\u062A {hospital} \u0641\u0642\u0637\u060C \u0628\u0627\u0644\u062F\u0648\u0631 \u0627\u0644\u0630\u064A \u0642\u0627\u0645 \u0628\u0647\u0627 \u0648\u0627\u0644\u0648\u0642\u062A \u0627\u0644\u062D\u0642\u064A\u0642\u064A. \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062A\u0642\u0646\u064A\u0629 \u0639\u0646\u062F \u0627\u0644\u0641\u062A\u062D.",
        "ap.au.filter": "\u0646\u0648\u0639 \u0627\u0644\u062D\u062F\u062B",
        "ap.au.who": "\u0645\u0646 (\u0627\u0644\u062F\u0648\u0631)",
        "ap.au.hospital": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "ap.au.what": "\u0645\u0627\u0630\u0627 \u062D\u062F\u062B",
        "ap.au.more": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
        "ap.au.none": "\u0644\u0627 \u0625\u062C\u0631\u0627\u0621\u0627\u062A \u0628\u0639\u062F.",
        "ap.au.detail": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644 \u0627\u0644\u062A\u0642\u0646\u064A\u0629",
        "ap.au.less": "\u0625\u062E\u0641\u0627\u0621 \u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
        "ap.ev.prealert": "\u0646\u062F\u0627\u0621 \u0625\u0633\u0639\u0627\u0641",
        "ap.ev.prealert_cancel": "\u0625\u0644\u063A\u0627\u0621 \u0646\u062F\u0627\u0621",
        "ap.ev.prealert_update": "\u062A\u062D\u062F\u064A\u062B \u0646\u062F\u0627\u0621",
        "ap.ev.reconcile": "\u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0648\u0627\u0635\u0644\u064A\u0646",
        "ap.ev.or_reconcile": "\u062A\u0633\u062C\u064A\u0644 \u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.ev.or_correct": "\u062A\u0635\u062D\u064A\u062D \u0627\u0644\u0625\u0644\u063A\u0627\u0621\u0627\u062A",
        "ap.ev.request": "\u0637\u0644\u0628 \u0645\u0645\u0631\u0636",
        "ap.ev.decision": "\u0642\u0631\u0627\u0631",
        "ap.ev.request_assign": "\u062A\u062E\u0635\u064A\u0635 \u0645\u0645\u0631\u0636",
        "ap.ev.request_confirm": "\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "ap.ev.request_start": "\u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "ap.ev.request_cancel": "\u0625\u0644\u063A\u0627\u0621 \u0637\u0644\u0628",
        "ap.ev.alert": "\u062A\u0646\u0628\u064A\u0647",
        "ap.ev.alert_close": "\u0625\u063A\u0644\u0627\u0642 \u062A\u0646\u0628\u064A\u0647",
        "ap.ev.alert_ack": "\u0627\u0633\u062A\u0644\u0627\u0645 \u062A\u0646\u0628\u064A\u0647",
        "ap.ev.whatif": "\u0645\u0627\u0630\u0627 \u0644\u0648",
        "ap.ev.settings": "\u0627\u0644\u0625\u0639\u062F\u0627\u062F\u0627\u062A",
        "ap.ev.transfer": "\u0646\u0642\u0644",
        "ap.ev.transfer_stage": "\u0645\u0631\u062D\u0644\u0629 \u0646\u0642\u0644",
        "ap.ev.orlist": "\u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.ev.census": "\u062A\u062D\u062F\u064A\u062B \u0625\u0634\u063A\u0627\u0644",
        "ap.ev.hl7": "\u0631\u0633\u0627\u0644\u0629 HL7",
        "ap.ev.forecast": "\u0625\u0639\u0627\u062F\u0629 \u062D\u0633\u0627\u0628",
        "ap.ev.feed": "\u062E\u0637 \u062D\u0643\u064A\u0645",
        "ap.ev.reset": "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0636\u0628\u0637",
        "ap.ev.user_role": "\u062A\u063A\u064A\u064A\u0631 \u062F\u0648\u0631",
        "ap.ev.user_active": "\u062A\u0641\u0639\u064A\u0644 \u0623\u0648 \u062A\u0639\u0637\u064A\u0644",
        "ap.ev.server_start": "\u0628\u062F\u0621 \u0627\u0644\u062E\u0627\u062F\u0645",
        "ap.ev.server_stop": "\u0625\u064A\u0642\u0627\u0641 \u0627\u0644\u062E\u0627\u062F\u0645",
        "ap.ev.error": "\u062E\u0637\u0623",
        "ap.hk.orSent": "\u0623\u064F\u0631\u0633\u0644\u062A \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A {id} \xB7 \u0642\u0628\u0644 \u062A\u0628\u064A\u0627\u0646 {aa} \u0645\u0646 {n} \u0631\u0633\u0627\u0626\u0644",
        "ap.hk.csSent": "\u0623\u064F\u0631\u0633\u0644 \u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644 {id} \xB7 \u0642\u0628\u0644 \u062A\u0628\u064A\u0627\u0646 {aa} \u0645\u0646 {n} \u0631\u0633\u0627\u0626\u0644",
        "ap.hk.superOnly": "\u0647\u0630\u0627 \u0627\u0644\u0625\u062C\u0631\u0627\u0621 \u0644\u0645\u0634\u0631\u0641 \u0627\u0644\u0645\u0646\u0635\u0629 \u0641\u0642\u0637.",
        "ap.hk.cut": "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639: \u0623\u0639\u062F \u0648\u0635\u0644\u0647 \u0645\u0646 \u0634\u0631\u064A\u0637 \u0627\u0644\u062A\u062C\u0631\u0628\u0629 \u0623\u0648\u0644\u064B\u0627.",
        "ap.hk.feed": "\u062E\u0637 \u062D\u0643\u064A\u0645",
        "ap.hk.lastMsg": "\u0622\u062E\u0631 \u0631\u0633\u0627\u0644\u0629 \u0648\u0635\u0644\u062A",
        "ap.hk.noMsg": "\u0644\u0645 \u062A\u0635\u0644 \u0631\u0633\u0627\u0626\u0644 \u0628\u0639\u062F",
        "ap.hk.link": "\u0637\u0631\u064A\u0642\u0629 \u0627\u0644\u0631\u0628\u0637",
        "ap.hk.linkV": "HL7 v2 \u0639\u0628\u0631 MLLP \xB7 \u0645\u062D\u0627\u0643\u0627\u0629 \u0639\u0644\u0649 \u0647\u0630\u0627 \u0627\u0644\u062C\u0647\u0627\u0632",
        "ap.hk.sim": "\u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u0645\u0646 \u062D\u0643\u064A\u0645 (\u0645\u062D\u0627\u0643\u0627\u0629)",
        "ap.hk.simTag": "\u0645\u062D\u0627\u0643\u0627\u0629: \u0647\u0630\u0647 \u0627\u0644\u0623\u0632\u0631\u0627\u0631 \u062A\u0645\u062B\u0651\u0644 \u0646\u0638\u0627\u0645 \u062D\u0643\u064A\u0645 \u0641\u064A \u0627\u0644\u062A\u062C\u0631\u0628\u0629\u060C \u0648\u0645\u0627 \u062A\u0631\u0633\u0644\u0647 \u0644\u064A\u0633 \u0628\u064A\u0627\u0646\u0627\u062A \u0645\u0633\u062A\u0634\u0641\u0649 \u062D\u0642\u064A\u0642\u064A\u0629.",
        "ap.hk.or": "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0629",
        "ap.hk.orSub": "\u0627\u0644\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0639\u062F\u0651\u0629 \u0644\u0647\u0630\u0627 \u0627\u0644\u064A\u0648\u0645 \u0641\u064A \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648: \u0623\u0646\u0648\u0627\u0639 \u0648\u0623\u0648\u0642\u0627\u062A \u0648\u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637.",
        "ap.hk.opType": "\u0627\u0644\u0639\u0645\u0644\u064A\u0629",
        "ap.hk.opStart": "\u0627\u0644\u0628\u062F\u0627\u064A\u0629",
        "ap.hk.opMin": "\u0627\u0644\u0645\u062F\u0629 (\u062F\u0642\u064A\u0642\u0629)",
        "ap.hk.noOps": "\u0644\u0627 \u0639\u0645\u0644\u064A\u0627\u062A \u0641\u064A \u0627\u0644\u0642\u0627\u0626\u0645\u0629.",
        "ap.hk.orGo": "\u0623\u0631\u0633\u0644 \u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.hk.orNote": "\u0628\u0639\u062F \u0627\u0644\u0625\u0631\u0633\u0627\u0644 \u062A\u0633\u062C\u0651\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0625\u0644\u063A\u0627\u0621\u0627\u062A \u0645\u0646 \u0635\u0641\u062D\u0629 \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \u0627\u0644\u0648\u0627\u0631\u062F\u0629.",
        "ap.hk.cs": "\u062A\u062D\u062F\u064A\u062B \u0627\u0644\u0625\u0634\u063A\u0627\u0644",
        "ap.hk.csSub": "\u062F\u062E\u0648\u0644 \u0645\u0631\u0636\u0649 \u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0648\u062E\u0631\u0648\u062C\u0647\u0645\u060C \u0643\u0645\u0627 \u064A\u0631\u0633\u0644\u0647\u0627 \u062D\u0643\u064A\u0645.",
        "ap.hk.admit": "\u062F\u062E\u0648\u0644",
        "ap.hk.discharge": "\u062E\u0631\u0648\u062C",
        "ap.hk.less.admit": "\u0623\u0646\u0642\u0635 \u0639\u062F\u062F \u0627\u0644\u062F\u0627\u062E\u0644\u064A\u0646",
        "ap.hk.more.admit": "\u0632\u0650\u062F \u0639\u062F\u062F \u0627\u0644\u062F\u0627\u062E\u0644\u064A\u0646",
        "ap.hk.less.discharge": "\u0623\u0646\u0642\u0635 \u0639\u062F\u062F \u0627\u0644\u062E\u0627\u0631\u062C\u064A\u0646",
        "ap.hk.more.discharge": "\u0632\u0650\u062F \u0639\u062F\u062F \u0627\u0644\u062E\u0627\u0631\u062C\u064A\u0646",
        "ap.hk.csGo": "\u0623\u0631\u0633\u0644 \u0627\u0644\u062A\u062D\u062F\u064A\u062B (\u062F\u062E\u0648\u0644 {a} \xB7 \u062E\u0631\u0648\u062C {d})",
        "ap.hk.csZero": "\u0627\u062E\u062A\u0631 \u062F\u062E\u0648\u0644\u064B\u0627 \u0623\u0648 \u062E\u0631\u0648\u062C\u064B\u0627 \u0648\u0627\u062D\u062F\u064B\u0627 \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.",
        "ap.hk.sent": "\u0645\u0627 \u0623\u064F\u0631\u0633\u0644 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629",
        "ap.hk.orOpen": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u062A\u0633\u062C\u064A\u0644 \u0627\u0644\u0639\u0646\u0627\u064A\u0629",
        "ap.hk.kind": "\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u062D\u062F\u062B",
        "ap.hk.kind.orlist": "\u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.hk.kind.census": "\u062A\u062D\u062F\u064A\u062B \u0625\u0634\u063A\u0627\u0644",
        "ap.hk.kind.prealert": "\u0625\u0646\u0630\u0627\u0631 \u0645\u0633\u0628\u0642 \u0645\u0646 \u0627\u0644\u0625\u0633\u0639\u0627\u0641",
        "ap.hk.kind.cancel": "\u0625\u0644\u063A\u0627\u0621 \u0625\u0646\u0630\u0627\u0631 \u0645\u0633\u0628\u0642",
        "ap.hk.kind.prealert_cancel": "\u0625\u0644\u063A\u0627\u0621 \u0625\u0646\u0630\u0627\u0631 \u0645\u0633\u0628\u0642",
        "ap.hk.orLine": "{n} \u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.hk.csLine": "\u062F\u062E\u0648\u0644 {a} \xB7 \u062E\u0631\u0648\u062C {d}",
        "ap.hk.batch": "\u0627\u0644\u0631\u0642\u0645",
        "ap.hk.content": "\u0627\u0644\u0645\u062D\u062A\u0648\u0649",
        "ap.hk.acks": "\u0627\u0644\u0642\u0628\u0648\u0644",
        "ap.hk.icu": "\u0641\u064A \u0627\u0644\u0639\u0646\u0627\u064A\u0629",
        "ap.hk.noneSent": "\u0644\u0645 \u064A\u064F\u0631\u0633\u0644 \u0634\u064A\u0621 \u0628\u0639\u062F \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629.",
        "ap.hk.msgsSub": "\u0646\u0648\u0639 \u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0647\u0648 \u0635\u064A\u063A\u0629 HL7 \u0646\u0641\u0633\u0647\u0627\u061B \u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u062D\u062F\u062B \u0647\u0648 \u0645\u0627 \u062A\u0639\u0646\u064A\u0647 \u0644\u062A\u0628\u064A\u0627\u0646.",
        "ap.hk.msgType": "\u0646\u0648\u0639 \u0627\u0644\u0631\u0633\u0627\u0644\u0629",
        "ap.hk.event": "\u062A\u0635\u0646\u064A\u0641 \u0627\u0644\u062D\u062F\u062B",
        "ap.hk.aa": "AA \xB7 \u0642\u064F\u0628\u0644\u062A",
        "ap.hk.ar": "AR \xB7 \u0631\u064F\u0641\u0636\u062A",
        "ap.hk.dup": "\u0645\u0643\u0631\u0631\u0629",
        "ap.hk.noMsgs": "\u0644\u0627 \u0631\u0633\u0627\u0626\u0644 \u0628\u0639\u062F.",
        "ap.ho.fresh": "\u062D\u062F\u064A\u062B\u0629",
        "ap.ho.stale": "\u0642\u062F\u064A\u0645\u0629",
        "ap.ho.noData": "\u0644\u0645 \u062A\u0635\u0644 \u0631\u0633\u0627\u0626\u0644 \u0628\u0639\u062F",
        "ap.ho.assumed": "\u0623\u0631\u0642\u0627\u0645 \u0627\u0641\u062A\u0631\u0627\u0636\u064A\u0629",
        "ap.ho.notYet": "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0644\u0645 \u062A\u0635\u0644 \u0645\u0646 \u0627\u0644\u062E\u0627\u062F\u0645 \u0628\u0639\u062F.",
        "ap.ho.title": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0627\u0644\u062A\u064A \u062A\u0633\u062A\u062E\u062F\u0645 \u062A\u0628\u064A\u0627\u0646",
        "ap.ho.sub": "\u0645\u0633\u062A\u0634\u0641\u0649 \u0623 \u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0639\u0631\u0636 \u0627\u0644\u0645\u0631\u0628\u0648\u0637 \u0628\u062E\u0637 \u062D\u0643\u064A\u0645 \u0627\u0644\u0645\u062D\u0627\u0643\u0649\u061B \u0627\u0644\u0628\u0642\u064A\u0629 \u0648\u0647\u0645\u064A\u0629 \u0648\u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647\u0627 \u0627\u0641\u062A\u0631\u0627\u0636.",
        "ap.ho.name": "\u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "ap.ho.units": "\u0627\u0644\u0648\u062D\u062F\u0627\u062A",
        "ap.ho.data": "\u062D\u062F\u0627\u062B\u0629 \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
        "ap.ho.int": "\u062D\u0627\u0644\u0629 \u0627\u0644\u062A\u0643\u0627\u0645\u0644",
        "ap.ho.self": "\u0647\u0630\u0627 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649",
        "ap.ho.open": "\u0627\u0644\u062A\u0641\u0627\u0635\u064A\u0644",
        "ap.ho.openOf": "\u062A\u0641\u0627\u0635\u064A\u0644 {name}",
        "ap.ho.back": "\u0643\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A",
        "ap.ho.unit": "\u0627\u0644\u0648\u062D\u062F\u0629",
        "ap.ho.cap": "\u0627\u0644\u0623\u0633\u0631\u0651\u0629",
        "ap.ho.ratio": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0643\u0644 \u0645\u0645\u0631\u0636",
        "ap.ho.roster": "\u0627\u0644\u062C\u062F\u0648\u0644 07 / 15 / 23",
        "ap.ho.censusNow": "\u0627\u0644\u0645\u0631\u0636\u0649 \u0627\u0644\u0622\u0646",
        "ap.ho.noUnits": "\u0644\u0627 \u0648\u062D\u062F\u0627\u062A.",
        "ap.ho.state": "\u0627\u0644\u062D\u0627\u0644\u0629",
        "ap.ho.lastData": "\u0622\u062E\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0635\u0644\u062A",
        "ap.ho.kind": "\u0645\u0635\u062F\u0631 \u0627\u0644\u0623\u0631\u0642\u0627\u0645",
        "ap.ho.kind.live": "\u062E\u0637 \u062D\u0643\u064A\u0645 (\u0645\u062D\u0627\u0643\u0627\u0629)",
        "ap.ho.kind.assumption": "\u0627\u0641\u062A\u0631\u0627\u0636 \u0644\u0644\u0639\u0631\u0636",
        "ap.ho.note": "\u0627\u0644\u0648\u0635\u0641",
        "ap.ho.selfNote": "\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0639\u0631\u0636: \u064A\u0635\u0644 \u062A\u0648\u0642\u0639\u0647 \u0648\u0625\u0634\u063A\u0627\u0644\u0647 \u0645\u0646 \u062E\u0637 \u062D\u0643\u064A\u0645 \u0627\u0644\u0645\u062D\u0627\u0643\u0649.",
        "ap.ho.demoNote": "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636: \u0644\u0627 \u062A\u0643\u0627\u0645\u0644 \u062D\u0642\u064A\u0642\u064A\u060C \u0648\u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636.",
        "ap.ho.int.connected": "\u0645\u062A\u0635\u0644",
        "ap.ho.int.cut": "\u0645\u0642\u0637\u0648\u0639",
        "ap.ho.int.demo": "\u0639\u0631\u0636 \u0641\u0642\u0637",
        "ap.br.pts": "{d} \u0646\u0642\u0637\u0629",
        "ap.br.title": "\u0645\u0644\u062E\u0635 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \xB7 {hospital} \xB7 {unit}",
        "ap.br.hours": "\u0645\u0646 {start} \u062D\u062A\u0649 {end}",
        "ap.br.planned": "\u0645\u062E\u0637\u0637 {n}",
        "ap.br.ifConfirmed": "{pct} \u0625\u0630\u0627 \u062A\u0623\u0643\u0651\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641",
        "ap.br.numbers": "\u0623\u0631\u0642\u0627\u0645 \u0627\u0644\u0644\u064A\u0644\u0629",
        "ap.br.need": "\u0627\u0644\u0645\u0637\u0644\u0648\u0628 \u0628\u0645\u0633\u062A\u0648\u0649 {level}",
        "ap.br.roster": "\u0627\u0644\u0645\u062C\u062F\u0648\u0644 (\u0645\u0624\u0643\u064E\u0651\u062F)",
        "ap.br.gap": "\u0627\u0644\u0641\u062C\u0648\u0629",
        "ap.br.gapN": "\u064A\u0646\u0642\u0635 {n}",
        "ap.br.noGap": "\u0644\u0627 \u0641\u062C\u0648\u0629",
        "ap.br.risk": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "ap.br.apart": "\u0627\u0644\u0641\u062C\u0648\u0629: \u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0646\u0627\u0642\u0635 \u0627\u0644\u0645\u062C\u062F\u0648\u0644. \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635: \u0646\u0633\u0628\u0629 \u0627\u0644\u0644\u064A\u0627\u0644\u064A \u0627\u0644\u0645\u062D\u062A\u0645\u0644\u0629 \u0627\u0644\u062A\u064A \u0644\u0627 \u064A\u0643\u0641\u064A \u0641\u064A\u0647\u0627 \u0627\u0644\u0645\u062C\u062F\u0648\u0644.",
        "ap.br.level": "\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637",
        "ap.br.sources": "\u0645\u0627 \u063A\u064A\u0651\u0631 \u0631\u0642\u0645 \u0627\u0644\u0644\u064A\u0644\u0629",
        "ap.br.base": "\u0627\u0644\u0628\u062F\u0627\u064A\u0629: \u0628\u0644\u0627 \u0625\u0634\u0627\u0631\u0627\u062A",
        "ap.br.inter": "\u0623\u062B\u0631 \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \u0645\u0639\u064B\u0627",
        "ap.br.nowRow": "\u0627\u0644\u0622\u0646",
        "ap.br.src": "\u0627\u0644\u0645\u0635\u062F\u0631",
        "ap.br.kind": "\u0627\u0644\u0646\u0648\u0639",
        "ap.br.effect": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635",
        "ap.br.kind.base": "\u0623\u0633\u0627\u0633",
        "ap.br.kind.call": "\u0646\u062F\u0627\u0621 \u0625\u0633\u0639\u0627\u0641",
        "ap.br.kind.orlist": "\u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A",
        "ap.br.kind.census": "\u062A\u062D\u062F\u064A\u062B \u0625\u0634\u063A\u0627\u0644",
        "ap.br.kind.transfers": "\u0646\u0642\u0644",
        "ap.br.kind.nurse": "\u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A",
        "ap.br.kind.inter": "\u062A\u062F\u0627\u062E\u0644",
        "ap.br.kind.now": "\u0627\u0644\u0646\u062A\u064A\u062C\u0629",
        "ap.br.noSources": "\u0644\u0627 \u0625\u0634\u0627\u0631\u0629 \u0648\u0644\u0627 \u0642\u0631\u0627\u0631 \u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0642\u0645 \u0628\u0639\u062F.",
        "ap.br.times": "\u0623\u0648\u0642\u0627\u062A \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A",
        "ap.br.scenario": "\u0648\u0642\u062A \u0627\u0644\u0633\u064A\u0646\u0627\u0631\u064A\u0648",
        "ap.br.engineAt": "\u0622\u062E\u0631 \u062A\u0634\u063A\u064A\u0644 \u0644\u0644\u0645\u062D\u0631\u0643 (\u0648\u0642\u062A \u062D\u0642\u064A\u0642\u064A)",
        "ap.br.dataAt": "\u0622\u062E\u0631 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0635\u0644\u062A (\u0648\u0642\u062A \u062D\u0642\u064A\u0642\u064A)",
        "ap.br.noData": "\u0644\u0645 \u062A\u0635\u0644 \u0628\u064A\u0627\u0646\u0627\u062A \u0628\u0639\u062F",
        "ap.br.open": "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0644\u064A\u0644\u0629 \u0648\u062A\u0646\u0628\u064A\u0647\u0627\u062A\u0647\u0627",
        "ap.br.req": "\u0637\u0644\u0628 \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A ({n})",
        "ap.br.alert": "\u062A\u0646\u0628\u064A\u0647: \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 {pct}",
        "ap.br.id": "\u0627\u0644\u0631\u0642\u0645",
        "ap.br.item": "\u0627\u0644\u0628\u0646\u062F",
        "ap.br.status": "\u0627\u0644\u062D\u0627\u0644\u0629",
        "ap.br.noOpen": "\u0644\u0627 \u0637\u0644\u0628\u0627\u062A \u0648\u0644\u0627 \u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0644\u0644\u064A\u0644\u0629.",
        "ap.br.handover": "\u0644\u0644\u062A\u0633\u0644\u064A\u0645:",
        "ap.br.handReq": "\u0627\u0644\u0637\u0644\u0628 {id}: {status}.",
        "ap.br.handRisk": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0622\u0646 {pct}.",
        "ap.br.generated": "\u0645\u0646 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u062D\u0631\u0643 {t} \xB7 \u0645\u062D\u0627\u0643\u0627\u0629: \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0645\u0631\u0636\u0649 \u0648\u0647\u0645\u064A\u0648\u0646",
        "ap.br.st.pending": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0645\u0648\u0627\u0641\u0642\u0629 \u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "ap.br.st.approved": "\u062A\u0645\u062A \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \xB7 \u0645\u062E\u0637\u0637",
        "ap.br.st.assigned": "\u062E\u064F\u0635\u0651\u0635 \u0645\u0645\u0631\u0636 \xB7 \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u062A\u0623\u0643\u064A\u062F",
        "ap.br.st.confirmed": "\u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0645\u0624\u0643\u064E\u0651\u062F",
        "ap.br.st.on_shift": "\u0628\u0627\u0634\u0631 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "ap.br.st.declined": "\u0645\u0631\u0641\u0648\u0636",
        "ap.br.st.cancelled": "\u0645\u0644\u063A\u0649",
        "ap.br.al.new": "\u062C\u062F\u064A\u062F",
        "ap.br.al.ongoing": "\u0645\u0633\u062A\u0645\u0631",
        "ap.br.al.rising": "\u062A\u0635\u0627\u0639\u062F",
        "ap.br.al.falling": "\u0627\u0646\u062E\u0641\u0636",
        "ap.br.al.closed": "\u0623\u064F\u063A\u0644\u0642",
        "ap.lg.all": "\u0627\u0644\u0643\u0644",
        "ap.lg.curve": "\u0627\u0644\u0645\u0646\u062D\u0646\u0649",
        "ap.lg.shape": "\u0627\u0644\u0634\u0643\u0644",
        "ap.lg.mean": "\u0627\u0644\u0645\u062A\u0648\u0633\u0637",
        "ap.lg.accuracy": "\u0647\u0630\u0627 \u0627\u0644\u0633\u062C\u0644 \u064A\u062A\u0639\u0644\u0645 \u0645\u0646 \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A \u0641\u0642\u0637: \u0643\u0645 \u064A\u0635\u0644 \u0641\u0639\u0644\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u064F\u0628\u0644\u064E\u0651\u063A \u0639\u0646\u0647\u0645\u060C \u0648\u0643\u0645 \u064A\u064F\u0644\u063A\u0649 \u0645\u0646 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u062D\u062C\u0648\u0632\u0629. \u062F\u0642\u0629 \u0627\u0644\u062A\u0648\u0642\u0639 \u0645\u0642\u0627\u0631\u0646\u0629\u064B \u0628\u0645\u0627 \u062D\u062F\u062B \u0641\u0639\u0644\u064B\u0627 \u062A\u062D\u062A\u0627\u062C \u0628\u064A\u0627\u0646\u0627\u062A \u062D\u0642\u064A\u0642\u064A\u0629 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0648\u0644\u0627 \u062A\u064F\u0639\u0631\u0636 \u0647\u0646\u0627.",
        "ap.lg.asOf": "\u0645\u062D\u062F\u0651\u062B \u062D\u062A\u0649 \u062A\u0634\u063A\u064A\u0644 \u0627\u0644\u0645\u062D\u0631\u0643 {t}",
        "ap.lg.axAmb": "\u0627\u0644\u0645\u062D\u0648\u0631: \u0646\u0633\u0628\u0629 \u0645\u0646 \u064A\u0635\u0644 \u0641\u0639\u0644\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u064F\u0628\u0644\u064E\u0651\u063A \u0639\u0646\u0647\u0645",
        "ap.lg.axOr": "\u0627\u0644\u0645\u062D\u0648\u0631: \u0646\u0633\u0628\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0627\u0644\u0645\u062D\u062C\u0648\u0632\u0629 \u0627\u0644\u062A\u064A \u062A\u064F\u0644\u063A\u0649",
        "tn.al.open": "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0627\u0644\u0645\u0641\u062A\u0648\u062D\u0629: {n}",
        "tn.h72.sub": "\u0627\u0644\u0645\u062F\u0649 \u0627\u0644\u0645\u062D\u062A\u0645\u0644 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629\u060C \u0648\u062E\u0637 {level} \u0627\u0644\u0644\u064A \u0628\u0646\u062E\u0637\u0637 \u0639\u0644\u064A\u0647\u060C \u0648{n} \u0645\u0633\u0627\u0631\u064B\u0627 \u0645\u0646 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644\u0627\u062A \u0627\u0644\u0645\u062D\u0633\u0648\u0628\u0629.",
        "em.or.notYet": "\u0644\u0645 \u064A\u064F\u0633\u062C\u064E\u0651\u0644 \u0627\u0644\u0625\u0644\u063A\u0627\u0621 \u0628\u0639\u062F",
        "em.or.booked|one": "\u0639\u0645\u0644\u064A\u0629 \u0648\u0627\u062D\u062F\u0629 \u0645\u062D\u062C\u0648\u0632\u0629",
        "em.or.booked|two": "\u0639\u0645\u0644\u064A\u062A\u0627\u0646 \u0645\u062D\u062C\u0648\u0632\u062A\u0627\u0646",
        "em.or.booked|few": "{n} \u0639\u0645\u0644\u064A\u0627\u062A \u0645\u062D\u062C\u0648\u0632\u0629",
        "em.or.booked|many": "{n} \u0639\u0645\u0644\u064A\u0629 \u0645\u062D\u062C\u0648\u0632\u0629",
        "em.or.booked|other": "{n} \u0639\u0645\u0644\u064A\u0629 \u0645\u062D\u062C\u0648\u0632\u0629",
        "em.in.max": "\u0644\u0627 \u0623\u0643\u062B\u0631 \u0645\u0646 {total}.",
        "tr.cancelled": "\u0645\u0644\u063A\u0649",
        "ap.h.data.cutNone": "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639\u060C \u0648\u0644\u0645 \u062A\u0635\u0644 \u0631\u0633\u0627\u0626\u0644 \u0641\u064A \u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629.",
        "ap.h.data.noneShort": "\u0644\u0645 \u062A\u0635\u0644 \u0631\u0633\u0627\u0626\u0644 \u0628\u0639\u062F",
        "ap.ho.waiting": "\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0623\u0648\u0644 \u0631\u0633\u0627\u0644\u0629",
        "nb.shift.day": "{weekday} {date}",
        "nb.shift.tonightDay": "\u0627\u0644\u0644\u064A\u0644\u0629 \xB7 {weekday} {date}",
        "ap.ho.rDay": "\u0645\u0645\u0631\u0636\u0648 \u0627\u0644\u0646\u0647\u0627\u0631",
        "ap.ho.rEve": "\u0645\u0645\u0631\u0636\u0648 \u0627\u0644\u0645\u0633\u0627\u0621",
        "ap.ho.rNight": "\u0645\u0645\u0631\u0636\u0648 \u0627\u0644\u0644\u064A\u0644",
        "ap.pctUnder1": "\u0623\u0642\u0644 \u0645\u0646 {pct}",
        "sh.feed.ok": "\u0645\u062D\u0627\u0643\u0627\u0629 \xB7 HL7",
        "sh.feed.cut": "\u0645\u0642\u0637\u0648\u0639 \xB7 HL7",
        "sh.foot.pill": "\u0645\u062D\u0627\u0643\u0627\u0629 \xB7 \u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0648\u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0647\u0645\u064A\u0629",
        "sh.brand.other": "Tebyan",
        "sh.search": "\u0628\u062D\u062B \u0641\u064A \u062A\u0628\u064A\u0627\u0646",
        "sh.search.none": "\u0644\u0627 \u0635\u0641\u062D\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0627\u0633\u0645 \u0641\u064A \u0642\u0627\u0626\u0645\u062A\u0643",
        "sh.demo.resetShort": "\u0625\u0639\u0627\u062F\u0629 \u0627\u0644\u0636\u0628\u0637",
        "sh.demo.feedCutShort": "\u0642\u0637\u0639 \u0627\u0644\u062E\u0637",
        "sh.demo.feedRestoreShort": "\u0648\u0635\u0644 \u0627\u0644\u062E\u0637",
        "sh.demo.storyShort": "\u0627\u0644\u0639\u0631\u0636",
        "sh.badge": "{n} \u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0625\u062C\u0631\u0627\u0621",
        "nb.risk.purpose": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0641\u064A \u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629 \u0642\u0627\u062F\u0645\u0629 \xB7 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 P80 \xB7 \u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 {warn}",
        "nb.rc.title": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0641\u064A \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u062A\u0633\u0639 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "nb.rc.after": "\u0628\u0639\u062F \u0625\u0634\u0627\u0631\u0629 {ids}",
        "nb.rc.afterMany": "\u0628\u0639\u062F \u0627\u0644\u0625\u0634\u0627\u0631\u0627\u062A {ids}",
        "nb.rc.afterDec": "\u0627\u0644\u0622\u0646: \u0628\u0639\u062F {ids} \u0648\u0627\u0644\u0642\u0631\u0627\u0631\u0627\u062A",
        "nb.rc.now": "\u0627\u0644\u0622\u0646",
        "nb.rc.before": "\u0642\u0628\u0644\u0647\u0627",
        "nb.rc.thr": "\u0639\u062A\u0628\u0629 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 {p}",
        "nb.rc.levels": "\u0644\u0648\u0646 \u0627\u0644\u0639\u0645\u0648\u062F \u0647\u0648 \u0627\u0644\u0645\u0633\u062A\u0648\u0649: \u0645\u0633\u062A\u0642\u0631\u060C \u062A\u0646\u0628\u064A\u0647\u060C \u062D\u0631\u062C",
        "nb.rc.aria": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0644\u0643\u0644 \u0645\u0646\u0627\u0648\u0628\u0629: {list}",
        "nb.rc.table": "\u0627\u0644\u0623\u0631\u0642\u0627\u0645 \u0643\u062C\u062F\u0648\u0644",
        "nb.rc.h.shift": "\u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629",
        "nb.mx.title": "\u0627\u0644\u062C\u062F\u0648\u0644 \u0645\u0642\u0627\u0628\u0644 \u0627\u0644\u062D\u0627\u062C\u0629 (P80)",
        "nb.mx.sub": "\u0627\u0644\u062D\u0627\u062C\u0629 \u0628\u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 P80: \u062A\u0643\u0641\u064A \u0641\u064A 8 \u0645\u0646 \u0643\u0644 10 \u0644\u064A\u0627\u0644\u064D. \u0627\u0644\u0645\u064A\u0632\u0627\u0646: \u0627\u0644\u0645\u062C\u062F\u0648\u0644\u0648\u0646 \u0646\u0627\u0642\u0635 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u064A\u0646.",
        "nb.mx.roster": "\u0645\u062C\u062F\u0648\u0644\u0648\u0646",
        "nb.mx.need": "\u0645\u0637\u0644\u0648\u0628\u0648\u0646",
        "nb.mx.bal": "\u0627\u0644\u0645\u064A\u0632\u0627\u0646",
        "nb.mx.planned": "\u0645\u062E\u0637\u0637 {n}",
        "nb.mx.tonight": "\u0627\u0644\u0644\u064A\u0644\u0629",
        "nb.wi.title": "\u0645\u0627\u0630\u0627 \u0644\u0648",
        "nb.wi.only": "\u062A\u062C\u0631\u0628\u0629 \u0641\u0642\u0637. \u0645\u0627 \u0628\u062A\u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u062E\u0637\u0629",
        "nb.wi.absent": "\u063A\u064A\u0627\u0628 \u0645\u0645\u0631\u0636 \u0627\u0644\u0644\u064A\u0644\u0629",
        "nb.wi.extra": "\u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A",
        "nb.wi.more": "\u062C\u0631\u0651\u0628 \u063A\u064A\u0631\u0647\u0627 \u0641\u064A \xAB\u0645\u0627\u0630\u0627 \u0644\u0648\xBB",
        "nb.wi.aria": "{what}: \u062E\u0637\u0631 \u0627\u0644\u0644\u064A\u0644\u0629 {p}",
        "nb.al.titleN": "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A ({n})",
        "nb.al.line": "\u062E\u0637\u0631 \u0646\u0642\u0635",
        "nb.al.over": "\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0639\u062A\u0628\u0629 {p}",
        "nb.al.at": "\u0639\u0646\u062F \u0627\u0644\u0625\u0637\u0644\u0627\u0642 {p}",
        "nb.al.closedN": "\u0627\u0644\u0645\u063A\u0644\u0642\u0629 ({n})",
        "nb.al.owner": "\u0627\u0644\u0645\u0633\u0624\u0648\u0644: {who}",
        "nb.req.titleN": "\u0637\u0644\u0628\u0627\u062A \u0627\u0644\u0645\u0645\u0631\u0636\u064A\u0646 ({n})",
        "nb.req.what": "{n} \u0625\u0636\u0627\u0641\u064A \u0644\u0645\u0646\u0627\u0648\u0628\u0629 {shift}",
        "nb.req.note": "\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0642\u0631\u0627\u0631 \u0648\u0644\u064A\u0633\u062A \u062A\u0639\u064A\u064A\u0646\u064B\u0627: \u064A\u064F\u0633\u062C\u0651\u0644 \u0648\u0635\u0648\u0644 \u0627\u0644\u0645\u0645\u0631\u0636 \u0628\u0639\u062F \u0627\u0644\u062A\u0623\u0643\u064A\u062F",
        "nb.shift.wt": "{weekday} {time}",
        "nb.net.h1": "\u0627\u0644\u0634\u0628\u0643\u0629: \u0623\u0633\u0631\u0651\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636\u060C \u0645\u062A\u0648\u0642\u0639\u0629 \u0627\u0644\u0641\u0631\u0627\u063A",
        "nb.net.purpose": "{n} \u0645\u0633\u062A\u0634\u0641\u064A\u0627\u062A \u0648\u0647\u0645\u064A\u0629 \xB7 \u0645\u0646 \u0627\u0644\u0622\u0646 \u062D\u062A\u0649 72 \u0633\u0627\u0639\u0629 \xB7 \u0645\u0633\u062A\u0648\u0649 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 P80",
        "nb.net.mx.travel": "\u0632\u0645\u0646 \u0627\u0644\u0648\u0635\u0648\u0644",
        "nb.net.mx.cap": "\u0627\u0644\u0633\u0639\u0629 / \u0627\u0644\u0645\u0634\u063A\u0648\u0644 \u0627\u0644\u0622\u0646",
        "nb.net.col.now": "\u0627\u0644\u0622\u0646",
        "nb.net.col.h24": "+24 \u0633",
        "nb.net.col.h48": "+48 \u0633",
        "nb.net.col.h72": "+72 \u0633",
        "nb.net.min": "{m} \u062F",
        "nb.net.self": "(\u0647\u0630\u0647 \u0627\u0644\u0648\u062D\u062F\u0629)",
        "nb.net.nobed": "\u0644\u0627 \u0633\u0631\u064A\u0631 {p}",
        "nb.net.lt1": "\u0623\u0642\u0644 \u0645\u0646 {p}",
        "nb.net.band.room": "\u0645\u062A\u0627\u062D",
        "nb.net.band.tight": "\u0639\u0644\u0649 \u0627\u0644\u062D\u062F",
        "nb.net.band.short": "\u0639\u062C\u0632",
        "nb.net.key": "\u0627\u0644\u0631\u0642\u0645 \u0627\u0644\u0643\u0628\u064A\u0631: \u0623\u0633\u0631\u0651\u0629 \u0641\u0627\u0631\u063A\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636 \u0628\u0645\u0633\u062A\u0648\u0649 P80 (\u0628\u0627\u0644\u0633\u0627\u0644\u0628 \u0639\u062C\u0632). \xAB\u0644\u0627 \u0633\u0631\u064A\u0631\xBB: \u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0644\u0627 \u064A\u0628\u0642\u0649 \u0633\u0631\u064A\u0631 \u0644\u0647 \u0645\u0645\u0631\u0636 \u0641\u0627\u0631\u063A\u064B\u0627.",
        "nb.net.how": "\u0643\u064A\u0641 \u062A\u064F\u0642\u0631\u0623 \u0627\u0644\u0623\u0631\u0642\u0627\u0645\u061F",
        "nb.net.cellAria": "{h}: {n} \u0628\u0645\u0633\u062A\u0648\u0649 P80\u060C \u0644\u0627 \u0633\u0631\u064A\u0631 {p}",
        "nb.net.more": "\u0627\u0644\u0645\u062F\u0649 \u0644\u0643\u0644 \u0645\u0633\u062A\u0634\u0641\u0649 (P10 \u0625\u0644\u0649 P80)",
        "nb.np.title": "\u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \xB7 {id}",
        "nb.np.move": "\u0646\u0642\u0644 {n} \u0645\u0646 {from} \u0625\u0644\u0649 {to}",
        "nb.np.when": "{min} \u062F\u0642\u064A\u0642\u0629 \xB7 {within}",
        "nb.np.within.now": "\u0627\u0644\u0622\u0646",
        "nb.np.within.h24": "\u062E\u0644\u0627\u0644 24 \u0633\u0627\u0639\u0629",
        "nb.np.within.h48": "\u062E\u0644\u0627\u0644 48 \u0633\u0627\u0639\u0629",
        "nb.np.within.h72": "\u062E\u0644\u0627\u0644 72 \u0633\u0627\u0639\u0629",
        "nb.np.why": "\u0627\u0644\u0633\u0628\u0628",
        "nb.np.note": "\u0644\u0627 \u0646\u0642\u0644 \u0628\u062F\u0648\u0646 \u0645\u0648\u0627\u0641\u0642\u0629 \xB7 \u0627\u0644\u0627\u0642\u062A\u0631\u0627\u062D \u0644\u064A\u0633 \u062D\u062C\u0632\u064B\u0627",
        "nb.np.none": "\u0644\u0627 \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0627\u0644\u0622\u0646.",
        "nb.np.noneWhy": "\u064A\u0642\u062A\u0631\u062D \u062A\u0628\u064A\u0627\u0646 \u0646\u0642\u0644\u064B\u0627 \u062D\u064A\u0646 \u0644\u0627 \u064A\u0628\u0642\u0649 \u0647\u0646\u0627 \u0633\u0631\u064A\u0631 \u0644\u0647 \u0645\u0645\u0631\u0636 \u0648\u064A\u0648\u062C\u062F \u0645\u0643\u0627\u0646 \u0642\u0631\u064A\u0628.",
        "nb.np.last": "\u0622\u062E\u0631 \u0646\u0642\u0644: {id} \xB7 {stage}",
        "nb.np.follow": "\u062A\u0627\u0628\u0650\u0639 \u0641\u064A \u0627\u0644\u0646\u0642\u0644\u0627\u062A",
        "nb.np.empty": "\u0644\u0627 \u0627\u0642\u062A\u0631\u0627\u062D",
        "sh.compute": "{n} \u0645\u0633\u062A\u0642\u0628\u0644 \u062E\u0644\u0627\u0644 {ms}",
        "tn.lt1": "\u0623\u0642\u0644 \u0645\u0646 1%",
        "tn.was.sig": "\u0643\u0627\u0646 {before} \u0642\u0628\u0644 \u0625\u0634\u0627\u0631\u0629 \u0627\u0644\u0625\u0633\u0639\u0627\u0641 {id}",
        "tn.was": "\u0643\u0627\u0646 {before} \u0642\u0628\u0644 {change}",
        "tn.bed.short": "\u0628\u0644\u0627 \u0645\u0645\u0631\u0636 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.bed.planned": "\u0645\u0645\u0631\u0636 \u0645\u062E\u0637\u0637",
        "tn.bed.aria2": "\u0633\u0631\u064A\u0631 {n}: {occ}\u060C \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062D\u0627\u062C\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 {pct}\u060C {cover}",
        "tn.key.occ": "\u0645\u0634\u063A\u0648\u0644 \u0627\u0644\u0622\u0646 ({n})",
        "tn.key.nurse": "\u0644\u0647 \u0645\u0645\u0631\u0636 \u0627\u0644\u0644\u064A\u0644\u0629 ({n})",
        "tn.key.hatched": "\u0628\u0644\u0627 \u0645\u0645\u0631\u0636 \u0627\u0644\u0644\u064A\u0644\u0629 ({n})",
        "tn.key.pct": "\u0627\u062D\u062A\u0645\u0627\u0644 \u0623\u0646 \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0633\u0631\u064A\u0631",
        "tn.key.station": "\u0645\u062D\u0637\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "tn.key.sim": "\u0645\u062D\u0627\u0643\u0627\u0629 \xB7 \u0628\u064A\u0627\u0646\u0627\u062A \u0648\u0647\u0645\u064A\u0629",
        "tn.floor.title": "\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.floor.sub": "{hospital} \xB7 {unit} (\u0645\u062D\u0627\u0643\u0627\u0629)",
        "tn.tbl.caption2": "\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0648\u062D\u062F\u0629 \u0627\u0644\u0644\u064A\u0644\u0629: \u0627\u0644\u0625\u0634\u063A\u0627\u0644 \u0627\u0644\u0622\u0646\u060C \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u062D\u0627\u062C\u0629\u060C \u0648\u0627\u0644\u062A\u063A\u0637\u064A\u0629",
        "tn.tbl.now": "\u0627\u0644\u0622\u0646",
        "tn.al.title": "\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A ({n})",
        "tn.al.none": "\u0644\u0627 \u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0645\u0641\u062A\u0648\u062D\u0629",
        "tn.al.pill.warning": "\u062A\u062D\u0630\u064A\u0631",
        "tn.al.none24": "\u0644\u0627 \u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0641\u064A \u0627\u0644\u0640 24 \u0633\u0627\u0639\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "tn.al.later": "\u0628\u0639\u062F 24 \u0633\u0627\u0639\u0629: {n} \u0623\u062E\u0631\u0649 \u0636\u0645\u0646 \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629",
        "tn.heat.lg.short": "\u0639\u062C\u0632 (\u22121 \u0623\u0648 \u0623\u0642\u0644)",
        "tn.l72.tip1": "\u0627\u0644\u0648\u0633\u064A\u0637 {p50} \xB7 \u0627\u0644\u0646\u0637\u0627\u0642 {range}",
        "tn.l72.tip2": "\u0644\u0647\u0627 \u0645\u0645\u0631\u0636 {staffed} \xB7 \u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 {risk}",
        "tn.l72.cap": "\u0627\u0644\u0633\u0639\u0629 {beds}",
        "tn.l72.now": "\u0627\u0644\u0622\u0646: {beds}",
        "tn.l72.lg.cap": "\u0627\u0644\u0633\u0639\u0629",
        "tn.l72.lg.staff": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636",
        "tn.l72.lg.p50": "\u0627\u0644\u0648\u0633\u064A\u0637",
        "tn.l72.lg.band": "\u0646\u0637\u0627\u0642 80% (P10\u2013P90)",
        "tn.al.pill.critical": "\u062D\u0631\u062C",
        "tn.al.row": "\u062E\u0637\u0631 \u0646\u0642\u0635 {pct} \xB7 {shift}",
        "tn.al.rowline": "\u062A\u062C\u0627\u0648\u0632 \u0627\u0644\u0639\u062A\u0628\u0629 {th} \xB7 {status}",
        "tn.why.title": "\u0644\u064A\u0634 \u062A\u063A\u064A\u0651\u0631 \u0627\u0644\u0631\u0642\u0645\u061F",
        "tn.why.sig": "\u0625\u0634\u0627\u0631\u0629 \u0627\u0644\u0625\u0633\u0639\u0627\u0641 {id} ({cause}\u060C {injured}\u060C \u0627\u0644\u0648\u0635\u0648\u0644 \u0628\u0639\u062F {min})",
        "tn.why.upc": "{cause} \u0631\u0641\u0639\u062A \u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629 \u0645\u0646 {before} \u0625\u0644\u0649 {now}.",
        "tn.why.downc": "{cause} \u062E\u0641\u0651\u0636\u062A \u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629 \u0645\u0646 {before} \u0625\u0644\u0649 {now}.",
        "tn.why.move": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629 \u0627\u0646\u062A\u0642\u0644 \u0645\u0646 {before} \u0625\u0644\u0649 {now} ({change}).",
        "tn.why.flat": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629 {now}\u060C \u0648\u0644\u0645 \u064A\u062A\u063A\u064A\u0651\u0631 \u0645\u0639 \u0622\u062E\u0631 \u062A\u062D\u062F\u064A\u062B.",
        "tn.why.plus1": "\u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A \u0648\u0627\u062D\u062F \u064A\u062E\u0641\u0636\u0647 \u0625\u0644\u0649 {after}.",
        "tn.why.planned": "\u0625\u0630\u0627 \u062A\u0623\u0643\u0651\u062F \u062A\u0643\u0644\u064A\u0641 \u0627\u0644\u0645\u0645\u0631\u0636 \u0627\u0644\u0625\u0636\u0627\u0641\u064A \u064A\u0646\u0632\u0644 \u0625\u0644\u0649 {after}.",
        "tn.why.confirmed": "\u062A\u0623\u0643\u0651\u062F \u062A\u0643\u0644\u064A\u0641 \u0627\u0644\u0645\u0645\u0631\u0636 \u0627\u0644\u0625\u0636\u0627\u0641\u064A\u060C \u0648\u0627\u0644\u062E\u0637\u0631 \u0627\u0644\u0622\u0646 {now}.",
        "tn.sk.title": "\u0645\u0635\u0627\u062F\u0631 \u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u0645\u062A\u0648\u0642\u0639 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.sk.wait": "\u0627\u0644\u0645\u0635\u0627\u062F\u0631: \u2014",
        "tn.sk.total": "\u0627\u0644\u0637\u0644\u0628 \u0627\u0644\u0645\u062A\u0648\u0642\u0639",
        "tn.sk.unit": "\u0633\u0631\u064A\u0631\u064B\u0627",
        "tn.sk.current": "\u0645\u0631\u0636\u0649 \u062D\u0627\u0644\u064A\u0648\u0646",
        "tn.sk.routine": "\u062F\u062E\u0648\u0644 \u0627\u0639\u062A\u064A\u0627\u062F\u064A",
        "tn.sk.signal": "\u0625\u0634\u0627\u0631\u0629 \u0627\u0644\u0625\u0633\u0639\u0627\u0641 {id} \xB7 {cause}",
        "tn.sk.foot": "\u0645\u0642\u0627\u0628\u0644 {beds} \u0644\u0647\u0627 \u0645\u0645\u0631\u0636 \xB7 \u0645\u062A\u0648\u0633\u0637 \u0627\u0644\u0646\u0645\u0648\u0630\u062C",
        "tn.heat.title": "\u0645\u064A\u0632\u0627\u0646 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0627\u062A \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "tn.heat.open": "\u0627\u0641\u062A\u062D \u0647\u0630\u0647 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0641\u064A \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629",
        "tn.heat.beds": "\u0627\u0644\u0623\u0633\u0631\u0651\u0629",
        "tn.heat.beds.sub": "(\u0627\u0644\u0641\u0627\u0626\u0636 \u0623\u0648 \u0627\u0644\u0639\u062C\u0632 \xB7 {level})",
        "tn.heat.nurses": "\u0627\u0644\u062A\u0645\u0631\u064A\u0636",
        "tn.heat.risk": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635",
        "tn.heat.lg.plus": "\u0641\u0627\u0626\u0636 (+1 \u0641\u0623\u0643\u062B\u0631)",
        "tn.heat.lg.zero": "\u0639\u0644\u0649 \u0627\u0644\u062D\u062F (0)",
        "tn.heat.lg.minus1": "\u0639\u062C\u0632 (\u22121)",
        "tn.heat.lg.minus2": "\u0639\u062C\u0632 (\u22122 \u0623\u0648 \u0623\u0643\u062B\u0631)",
        "tn.heat.lg.risk": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635: \u062A\u062D\u0630\u064A\u0631 \u0645\u0646 {warn}\u060C \u062D\u0631\u062C \u0645\u0646 {urgent}",
        "tn.tabs": "\u0639\u0631\u0636 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.view.dash": "\u0644\u0648\u062D\u0629 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.view.floor": "\u062A\u0648\u0632\u064A\u0639 \u0627\u0644\u0623\u0633\u0631\u0651\u0629",
        "tn.title": "\u0627\u0644\u0644\u064A\u0644\u0629: \u0647\u0644 \u064A\u0643\u0641\u064A \u062C\u062F\u0648\u0644 \u0627\u0644\u0644\u064A\u0644\u0629\u061F",
        "tn.sub": "{shift} \xB7 {weekday} {date} \xB7 {hours} \xB7 {unit}",
        "tn.shiftn.night": "\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644",
        "tn.shiftn.day": "\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0646\u0647\u0627\u0631",
        "tn.shiftn.eve": "\u0645\u0646\u0627\u0648\u0628\u0629 \u0627\u0644\u0645\u0633\u0627\u0621",
        "tn.kpi.occ": "\u0625\u0634\u063A\u0627\u0644 \u0627\u0644\u0623\u0633\u0631\u0651\u0629",
        "tn.kpi.occ.sub": "{n} \u0645\u0646 {cap}",
        "tn.kpi.free": "\u0623\u0633\u0631\u0651\u0629 \u0644\u0647\u0627 \u0645\u0645\u0631\u0636 \u0645\u062A\u0627\u062D\u0629 \u0627\u0644\u0622\u0646",
        "tn.kpi.nurses": "\u0645\u064A\u0632\u0627\u0646 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.kpi.nurses.sub": "{roster} \u0645\u062C\u062F\u0648\u0644\u0648\u0646 \xB7 {need} \u0645\u0637\u0644\u0648\u0628\u0648\u0646",
        "tn.kpi.risk": "\u062E\u0637\u0631 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629",
        "tn.hist.title": "{n} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629: \u0643\u0645 \u0633\u0631\u064A\u0631\u064B\u0627 \u062A\u062D\u062A\u0627\u062C \u0627\u0644\u0644\u064A\u0644\u0629\u061F",
        "tn.hist.staff": "{beds} \u0644\u0647\u0627 \u0645\u0645\u0631\u0636",
        "tn.hist.foot": "{n} \u0645\u0646 {total} \u062A\u062A\u062C\u0627\u0648\u0632 {beds} = {pct}",
        "tn.hist.aria": "\u0639\u062F\u062F \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \u0627\u0644\u0645\u0637\u0644\u0648\u0628\u0629 \u0627\u0644\u0644\u064A\u0644\u0629 \u0641\u064A {n} \u0644\u064A\u0644\u0629 \u0645\u062D\u062A\u0645\u0644\u0629",
        "tn.fan.title": "\u062A\u0648\u0642\u0639 \u0627\u062D\u062A\u064A\u0627\u062C \u0627\u0644\u0623\u0633\u0631\u0651\u0629 \xB7 \u0627\u0644\u0640 72 \u0633\u0627\u0639\u0629 \u0627\u0644\u0642\u0627\u062F\u0645\u0629",
        "tn.panel.head2": "{shift} \xB7 {unit}",
        "tn.panel.date": "{weekday} {date} \xB7 {hours}",
        "tn.act.note": "\u064A\u0630\u0647\u0628 \u0627\u0644\u0637\u0644\u0628 \u0644\u0625\u062F\u0627\u0631\u0629 \u0627\u0644\u062A\u0645\u0631\u064A\u0636 \u0644\u0644\u0645\u0648\u0627\u0641\u0642\u0629",
        "tn.sk.or": "\u0642\u0627\u0626\u0645\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A (\u062D\u0643\u064A\u0645)",
        "em.c1": "\u0639\u0646\u062F \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A",
        "em.c2": "\u064A\u0637\u0644\u0639: \u0623\u0639\u062F\u0627\u062F \u0641\u0642\u0637",
        "em.c2.sub": "\u0627\u0644\u0631\u0633\u0627\u0644\u0629 \u0644\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0628\u0644\u0627 \u0623\u0633\u0645\u0627\u0621 \u0648\u0644\u0627 \u0646\u0635 \u0648\u0644\u0627 \u0635\u0648\u062A.",
        "em.c3": "\u064A\u0635\u0644 \u0625\u0644\u0649 \u062A\u0628\u064A\u0627\u0646",
        "em.c3.sub|one": "\u0631\u0633\u0627\u0644\u0629 HL7 \u0648\u0627\u062D\u062F\u0629 \u0625\u0644\u0649 {hospital}\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "em.c3.sub|two": "\u0631\u0633\u0627\u0644\u062A\u0627 HL7 \u0625\u0644\u0649 {hospital}\u060C \u0631\u0633\u0627\u0644\u0629 \u0644\u0643\u0644 \u0645\u0635\u0627\u0628\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "em.c3.sub|few": "{n} \u0631\u0633\u0627\u0626\u0644 HL7 \u0625\u0644\u0649 {hospital}\u060C \u0631\u0633\u0627\u0644\u0629 \u0644\u0643\u0644 \u0645\u0635\u0627\u0628\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "em.c3.sub|many": "{n} \u0631\u0633\u0627\u0644\u0629 HL7 \u0625\u0644\u0649 {hospital}\u060C \u0631\u0633\u0627\u0644\u0629 \u0644\u0643\u0644 \u0645\u0635\u0627\u0628\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "em.c3.sub|other": "{n} \u0631\u0633\u0627\u0644\u0629 HL7 \u0625\u0644\u0649 {hospital}\u060C \u0631\u0633\u0627\u0644\u0629 \u0644\u0643\u0644 \u0645\u0635\u0627\u0628\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "em.c3.sub0": "\u0631\u0633\u0627\u0644\u0629 HL7 \u0644\u0643\u0644 \u0645\u0635\u0627\u0628 \u0625\u0644\u0649 {hospital}\u060C \u0641\u064A\u0647\u0627 \u0644\u0648\u0646 \u0627\u0644\u0641\u0631\u0632 \u0641\u0642\u0637.",
        "em.legend": "\u0627\u0644\u0633\u0628\u0628 \xB7 \u0627\u0644\u0639\u062F\u062F \xB7 \u0627\u0644\u0641\u0631\u0632 \xB7 \u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644",
        "em.cc.total0": "\u2014 \u0645\u0635\u0627\u0628\u064A\u0646",
        "em.check": "\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644",
        "em.why.check": "\u0639\u0644\u0651\u0645 \xAB\u062A\u0623\u0643\u062F \u0645\u0646 \u0627\u0644\u0623\u0639\u062F\u0627\u062F \u0642\u0628\u0644 \u0627\u0644\u0625\u0631\u0633\u0627\u0644\xBB \u0623\u0648\u0644\u064B\u0627.",
        "em.unsure.line": "\u062A\u062D\u0642\u0642 \u0645\u0646 \u0647\u0630\u0627: {fields}. \u0643\u0644\u0645\u0629 \u0641\u064A \u0627\u0644\u0646\u062F\u0627\u0621 \u063A\u064A\u0631 \u0623\u0643\u064A\u062F\u0629\u061B \u0631\u0627\u062C\u0639\u0647\u0627 \u062B\u0645 \u0639\u0644\u0651\u0645 \u0627\u0644\u0645\u0631\u0628\u0639.",
        "em.hl7.none": "\u062A\u0638\u0647\u0631 \u0627\u0644\u0631\u0633\u0627\u0626\u0644 \u0647\u0646\u0627 \u0628\u0639\u062F \u0642\u0631\u0627\u0621\u0629 \u0627\u0644\u0623\u0639\u062F\u0627\u062F.",
        "em.code.wait": "\u0644\u0645 \u062A\u064F\u0631\u0633\u0644",
        "em.arrived": "\u0648\u0635\u0644\u062A \u0627\u0644\u0623\u0639\u062F\u0627\u062F: {aa} \u0645\u0642\u0628\u0648\u0644\u0629 (AA).",
        "em.arrived.ar": "\u0648\u0635\u0644\u062A \u0627\u0644\u0623\u0639\u062F\u0627\u062F: {aa} \u0645\u0642\u0628\u0648\u0644\u0629 (AA)\u060C \u0648{ar} \u0645\u0631\u0641\u0648\u0636\u0629 (AR).",
        "em.lib": "\u0645\u0643\u062A\u0628\u0629 \u0627\u0644\u0646\u062F\u0627\u0621\u0627\u062A",
        "em.lib.n|one": "\u0646\u062F\u0627\u0621 \u0648\u0627\u062D\u062F \u0628\u0644\u063A\u062A\u064A\u0646",
        "em.lib.n|two": "\u0646\u062F\u0627\u0621\u0627\u0646 \u0628\u0644\u063A\u062A\u064A\u0646",
        "em.lib.n|few": "{n} \u0646\u062F\u0627\u0621\u0627\u062A \u0628\u0644\u063A\u062A\u064A\u0646",
        "em.lib.n|many": "{n} \u0646\u062F\u0627\u0621\u064B \u0628\u0644\u063A\u062A\u064A\u0646",
        "em.lib.n|other": "{n} \u0646\u062F\u0627\u0621 \u0628\u0644\u063A\u062A\u064A\u0646",
        "nb.al.moreN": "\u062A\u0646\u0628\u064A\u0647\u0627\u062A \u0623\u062E\u0631\u0649 ({n})",
        "nb.np.approvedT": "\u062A\u0645\u062A \u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \xB7 {id}: \u0645\u0646 {from} \u0625\u0644\u0649 {to}",
        "nb.np.declinedT": "\u0631\u064F\u0641\u0636 \xB7 {id}: \u0645\u0646 {from} \u0625\u0644\u0649 {to}",
        "nb.np.cancelledT": "\u0623\u064F\u0644\u063A\u064A \xB7 {id}: \u0645\u0646 {from} \u0625\u0644\u0649 {to}",
        "nb.np.stageNow": "\u0627\u0644\u0645\u0631\u062D\u0644\u0629 \u0627\u0644\u0622\u0646"
      };
    }
  });

  // console/i18n/en.json
  var require_en = __commonJS({
    "console/i18n/en.json"(exports, module) {
      module.exports = {
        "app.name": "Tebyan",
        "app.dir": "ltr",
        "app.lang": "en",
        "app.switchLang": "\u0627\u0644\u0639\u0631\u0628\u064A\u0629",
        "sim.badge": "Simulation \xB7 fictional patients",
        "sim.voices": "Synthetic voices",
        "signin.line": "How many nurses does the ICU need tonight? Tebyan works it out across 2,000 possible futures.",
        "signin.enter": "Sign in with the hospital account (simulated)",
        "signin.story": "Watch the story \xB7 2 minutes",
        "roles.title": "Choose your role",
        "roles.fine": "Simulation: no passwords. In a pilot, sign-in goes through the hospital's system.",
        "roles.lead": "The demo is a story in four steps, in this order. Pick a step to enter as that role.",
        "roles.path": "The demo path",
        "roles.setup": "Setup and platform",
        "role.ems.step": "Sends the ambulance call: counts only, no names.",
        "role.icu.step": "Sees the risk jump and asks for a ninth nurse.",
        "role.nursing.step": "Approves the request, and the risk drops.",
        "role.beds.step": "Approves a transfer to a hospital with room.",
        "roles.home": "Home page: {page}",
        "roles.signout": "Sign out",
        "role.ems.name": "Civil Defence EMS",
        "role.ems.who": "A dispatcher or paramedic, outside the hospital",
        "role.ems.why": "Turns the radio call into counts and sends them to the hospital, then updates or cancels the call. Sees nothing of the hospital's data.",
        "role.icu.name": "ICU charge nurse",
        "role.icu.who": "Runs tonight's shift in the unit",
        "role.icu.why": "Sees tonight and the 72 hours for the unit, asks for an extra nurse and follows the request until the shift starts, and records actual arrivals and OR cancellations.",
        "role.nursing.name": "Nursing management",
        "role.nursing.who": "Director of nursing",
        "role.nursing.why": "Decides nurse requests step by step: approve, assign a qualified nurse from the pool, confirm. Watches risk and alerts across shifts and tests scenarios.",
        "role.beds.name": "Bed manager",
        "role.beds.who": "Patient-flow coordinator",
        "role.beds.why": "Compares free beds across the hospital network, moves each transfer through its stages, and watches capacity and census. No transfer without a yes.",
        "role.admin.name": "Hospital admin",
        "role.admin.who": "The hospital's IT and operations team",
        "role.admin.why": "Configures units, rosters, the planning level and alert thresholds, manages users and their roles, and reads the audit log, for this hospital only.",
        "role.super.name": "Platform super admin",
        "role.super.who": "The Tebyan or Hakeem platform team",
        "role.super.why": "Watches system health, the Hakeem integration, every hospital, the model assumptions and the audit log. Sees no clinical data.",
        "role.visitor.name": "Visitor",
        "section.forecast": "Forecast",
        "section.signals": "Signals",
        "section.decisions": "Decisions",
        "section.reports": "Reports",
        "section.admin": "Administration",
        "section.platform": "Platform",
        "page.risk.name": "Risk overview",
        "page.risk.purpose": "The odds of a shortfall on every coming shift, riskiest first, with the requests waiting for a step and the alerts.",
        "page.tonight.name": "Tonight",
        "page.tonight.purpose": "One question, answered with odds: will tonight's roster be enough?",
        "page.hours72.name": "72 hours",
        "page.hours72.purpose": "The coming 9 shifts as a fan of futures, the risk per shift, and a time scrubber.",
        "page.why.name": "Why it changed",
        "page.why.purpose": "Which signal moved the forecast, and by how much. Trust comes from explanation.",
        "page.whatif.name": "What-if",
        "page.whatif.purpose": "Test a decision before taking it. Nothing is saved.",
        "page.ems-new.name": "New call",
        "page.ems-new.purpose": "The radio call becomes counts that you check and send to the hospital.",
        "page.ems-sent.name": "Sent calls",
        "page.ems-sent.purpose": "Your sent calls: their status, when the hospital received them, and updating or cancelling them.",
        "page.incoming.name": "Incoming signals",
        "page.incoming.purpose": "What came in from the ambulance and Hakeem and changed the forecast, and what actually happened: how many arrived, how many operations were cancelled.",
        "page.orlist.name": "OR list",
        "page.orlist.purpose": "Tomorrow's booked operations as a signal, with the cancellation odds learned over time.",
        "page.census.name": "Census updates",
        "page.census.purpose": "Admissions and discharges as counts: ADT messages with no identity.",
        "page.requests.name": "Requests",
        "page.requests.purpose": "Extra-nurse requests with their steps: approval, a qualified nurse, confirmation, the start of the shift.",
        "page.alerts.name": "Alerts",
        "page.alerts.purpose": "Risk crossed a threshold: who was told, and when.",
        "page.network.name": "Network",
        "page.network.purpose": "Where a staffed bed is likely free, across 6 fictional hospitals, over 72 hours.",
        "page.transfers.name": "Transfers",
        "page.transfers.purpose": "Transfers by stage, from the suggestion to arrival; the census changes only at departure.",
        "page.briefing.name": "Shift briefing",
        "page.briefing.purpose": "One A4 page for the handover: tonight's numbers, what changed them, the data times and the planning level.",
        "page.ledger.name": "Reliability ledger",
        "page.ledger.purpose": "How Tebyan learns from the signals: how many EMS casualties actually arrive, how many operations are cancelled.",
        "page.units.name": "Units & rosters",
        "page.units.purpose": "Capacity, nurse ratio and each shift's roster for this hospital. A change is a draft: you see its effect on every dated shift before applying it, for this session only.",
        "page.users.name": "Users & roles",
        "page.users.purpose": "This hospital's accounts (IDs, no names): search, change a role, deactivate an account, for this session only.",
        "page.planning.name": "Planning & alerts",
        "page.planning.purpose": "The planning level in plain words, how many shifts it changes, and the alert thresholds.",
        "page.health.name": "System health",
        "page.health.purpose": "Is the service running, is the data fresh, can the engine produce a forecast; with the versions and the last check.",
        "page.hakeem.name": "Hakeem integration",
        "page.hakeem.purpose": "The Hakeem feed and its HL7 messages; send the OR list and census updates in simulation.",
        "page.assumptions.name": "Assumptions",
        "page.assumptions.purpose": "Every number the forecast is built on: its name, value, source type and source.",
        "page.hospitals.name": "Hospitals",
        "page.hospitals.purpose": "The hospitals using Tebyan: units, data freshness and integration status, with the details of each hospital.",
        "page.audit.name": "Audit log",
        "page.audit.purpose": "Every action: who did it, their role, the hospital and the time, with the technical detail on expand.",
        "act.tonight": "request a nurse",
        "act.whatif": "run a scenario",
        "act.ems-new": "send a call",
        "act.incoming": "record arrivals",
        "act.orlist": "run the OR-list simulator",
        "act.census": "run the census simulator",
        "act.requests:create": "request a nurse",
        "act.requests:decide": "approve or decline a request",
        "act.alerts": "acknowledge an alert",
        "act.network": "decide a transfer",
        "act.units": "change units and rosters",
        "act.users": "change users",
        "act.planning": "change planning and alerts",
        "act.hakeem": "run the simulators",
        "rbac.denied": "The {role} role cannot {act} on {page}.",
        "rbac.signin": "Sign in and choose a role first.",
        "access.A": "acts",
        "access.V": "views",
        "access.-": "no access",
        "drawer.open": "Simulation tools",
        "drawer.note": "Not part of the system",
        "drawer.reset": "Reset this session",
        "drawer.feedCut": "Cut the Hakeem feed",
        "drawer.feedRestore": "Restore the Hakeem feed",
        "drawer.story": "Play the story",
        "drawer.role": "Switch role",
        "drawer.close": "Close",
        "app.switchShort": "\u0639",
        "nav.sections": "Sections",
        "nav.menu": "Menu",
        "nav.pages": "Pages in this section",
        "feed.ok": "Hakeem feed live",
        "feed.cut": "Hakeem feed cut",
        "foot.note": "Simulation \xB7 every number comes from Tebyan's engine. Shortfall odds = the share of futures that need more beds than the roster covers.",
        "transport.local": "HL7 \xB7 MLLP {endpoint}",
        "transport.cloud": "HL7 \xB7 simulated",
        "compute.ms": "{n} futures in {ms} ms",
        "compute.plain": "{n} futures",
        where: "{unit} \xB7 {clock}",
        "role.menu": "Account",
        "state.loading": "Loading\u2026",
        "state.error": "Could not reach the Tebyan server.",
        "state.lost": "Lost the connection to the Tebyan server. Check that it is running.",
        "state.empty": "Nothing here yet.",
        "stop.title": "No data, no forecast",
        "stop.hidden": "The numbers are hidden until the Hakeem feed is back.",
        "denied.page": "This page is not part of your role.",
        "n.nurses|zero": "0 nurses",
        "n.nurses|one": "1 nurse",
        "n.nurses|two": "2 nurses",
        "n.nurses|few": "{n} nurses",
        "n.nurses|many": "{n} nurses",
        "n.nurses|other": "{n} nurses",
        "n.beds|zero": "0 beds",
        "n.beds|one": "1 bed",
        "n.beds|two": "2 beds",
        "n.beds|few": "{n} beds",
        "n.beds|many": "{n} beds",
        "n.beds|other": "{n} beds",
        "n.injured|zero": "no injured",
        "n.injured|one": "1 injured",
        "n.injured|two": "2 injured",
        "n.injured|few": "{n} injured",
        "n.injured|many": "{n} injured",
        "n.injured|other": "{n} injured",
        "n.min|one": "1 minute",
        "n.min|two": "2 minutes",
        "n.min|few": "{n} minutes",
        "n.min|many": "{n} minutes",
        "n.min|other": "{n} minutes",
        "n.msgs|one": "1 HL7 message",
        "n.msgs|two": "2 HL7 messages",
        "n.msgs|few": "{n} HL7 messages",
        "n.msgs|many": "{n} HL7 messages",
        "n.msgs|other": "{n} HL7 messages",
        "ord.1": "first",
        "ord.2": "second",
        "ord.3": "third",
        "ord.4": "fourth",
        "ord.5": "fifth",
        "ord.6": "sixth",
        "ord.7": "seventh",
        "ord.8": "eighth",
        "ord.9": "ninth",
        "ord.10": "tenth",
        "ord.11": "eleventh",
        "ord.12": "twelfth",
        "ord.13": "thirteenth",
        "ord.14": "fourteenth",
        "ord.15": "fifteenth",
        "ord.16": "sixteenth",
        "ord.17": "seventeenth",
        "ord.18": "eighteenth",
        "ord.19": "nineteenth",
        "ord.20": "twentieth",
        "ord.21": "twenty-first",
        "tri.red": "red",
        "tri.yellow": "yellow",
        "tri.green": "green",
        "cause.FIRE": "fire",
        "cause.RTA": "road traffic collision",
        "cause.COLLAPSE": "building collapse",
        "cause.HAZMAT": "gas leak",
        "cause.OTHER": "other",
        "change.call": "the Civil Defence call",
        "change.orlist": "tomorrow's OR list",
        "change.census": "the census update",
        "change.nurse": "nursing management's approval",
        "change.transfer": "the transfer",
        "change.settings": "the settings change",
        "change.arrivals": "recording the arrivals",
        "change.cancellations": "recording the cancellations",
        "status.ok": "Enough nurses",
        "strip.idle": "Waiting for signals \xB7 last computed at {time} \xB7 {n} possible nights per shift",
        "strip.sending": "A radio call is arriving from Civil Defence\u2026 Tebyan takes only the counts",
        "strip.call": "Civil Defence call {id} \xB7 {cause} \xB7 {injured}",
        "strip.eta": "arriving in {min}",
        "strip.hl7": "Counts only \xB7 {msgs} accepted",
        "tonight.when": "Tonight \xB7 {weekday} {date} \xB7 {start} to {end}",
        "tonight.q": "Chance that {nurses} won't be enough tonight",
        "tonight.nights|zero": "In none of {total} possible nights does the ICU need more than {beds}.",
        "tonight.nights|one": "In {*n} of {total} possible nights, the ICU needs more than {beds}.",
        "tonight.nights|two": "In {*n} of {total} possible nights, the ICU needs more than {beds}.",
        "tonight.nights|few": "In {*n} of {total} possible nights, the ICU needs more than {beds}.",
        "tonight.nights|many": "In {*n} of {total} possible nights, the ICU needs more than {beds}.",
        "tonight.nights|other": "In {*n} of {total} possible nights, the ICU needs more than {beds}.",
        "tonight.was": "It was {pct} before {change}",
        "tonight.alerted": "Nursing management was alerted at {time}",
        "tonight.need|one": "Needed at {level}: {*need} nurse \xB7 on the roster {*roster}",
        "tonight.need|two": "Needed at {level}: {*need} nurses \xB7 on the roster {*roster}",
        "tonight.need|few": "Needed at {level}: {*need} nurses \xB7 on the roster {*roster}",
        "tonight.need|many": "Needed at {level}: {*need} nurses \xB7 on the roster {*roster}",
        "tonight.need|other": "Needed at {level}: {*need} nurses \xB7 on the roster {*roster}",
        "tonight.decide.short": "A {ord} nurse cuts the odds from {*a} to {*b}.",
        "tonight.decide.ok": "Tonight's roster covers {*c} of the possible nights. With a {ord} nurse: {*c1}.",
        "tonight.decide.pending": "A {ord} nurse was requested ({id}); waiting for nursing management. With it the odds fall to {*b}.",
        "tonight.approved": "Nursing management approved {id}: {nurses} on tonight's roster.",
        "tonight.ask": "Request a nurse for this shift",
        "tonight.asked": "Request sent",
        "tonight.open72": "Open the 72 hours",
        "dist.title": "{n} possible nights",
        "dist.sub": "How many beds will the ICU need tonight? Each bar is the number of nights that need that many beds.",
        "dist.before": "Before {change}",
        "dist.enough": "{nurses} are enough",
        "dist.short": "Not enough",
        "dist.staff": "{beds} \xB7 what {nurses} cover",
        "dist.plus1": "{n} \xB7 with a {ord} nurse",
        "dist.tail|zero": "No night when {nurses} are not enough",
        "dist.tail|one": "1 night when {nurses} are not enough",
        "dist.tail|two": "2 nights when {nurses} are not enough",
        "dist.tail|few": "{n} nights when {nurses} are not enough",
        "dist.tail|many": "{n} nights when {nurses} are not enough",
        "dist.tail|other": "{n} nights when {nurses} are not enough",
        "dist.cap": "Beds needed tonight, out of {n} simulated nights",
        "dist.capShift": "Beds needed in this shift, out of {n} futures",
        "h72.title": "The next 72 hours",
        "h72.sub": "The likely range of each shift, the {level} line we plan on, and 24 of the computed futures.",
        "h72.band": "Reasonable range P10\u2013P90",
        "h72.prev": "{level} before {change}",
        "h72.staff": "What the roster covers",
        "h72.cap": "Capacity {n}",
        "h72.paths": "24 futures",
        "h72.now": "Now {time}",
        "h72.tick": "+{h} h",
        "h72.need": "Need {*need} \xB7 roster {*roster}",
        "h72.tonight": "Tonight {start}",
        "h72.when": "{weekday} {start}",
        "h72.scrub": "Choose a shift: drag or use the arrow keys",
        "h72.side.odds": "Chance of a shortfall",
        "h72.side.need": "Needed at {level}",
        "h72.side.roster": "On the roster",
        "h72.side.range": "Reasonable range",
        "h72.side.free": "Chance of no staffed bed free",
        "h72.range": "{range} beds",
        "h72.aria": "Fan of futures for the next nine shifts",
        "role.ems.short": "EMS",
        "role.icu.short": "ICU charge nurse",
        "role.nursing.short": "Nursing management",
        "role.beds.short": "Bed manager",
        "role.admin.short": "Hospital admin",
        "role.super.short": "Super admin",
        "role.icu.ini": "N",
        "fan.y": "beds",
        "drawer.session": "Session",
        "drawer.feed": "Hakeem feed",
        "drawer.storyH": "Story",
        "drawer.resetDone": "This session is back at the start of the demo.",
        "toast.requested": "Request {id} went to nursing management.",
        "tab.viewOnly": "view only",
        "ems.lib": "Call library \xB7 4 calls in 2 languages",
        "ems.call": "Call {n} \xB7 {cause}",
        "ems.stage": "Stage call",
        "ems.langAr": "Arabic",
        "ems.langEn": "English",
        "ems.side": "At Civil Defence",
        "ems.sideSub": "The voice and the words stay here, on the ambulance's device.",
        "ems.play": "Play the call",
        "ems.playing": "On air\u2026",
        "ems.again": "Play again",
        "ems.desk": "Hospital: {text}",
        "ems.fields": "Cause \xB7 total \xB7 triage \xB7 arrival",
        "ems.gate": "Out: counts only",
        "ems.gateNote": "No names, no text, no voice.",
        "ems.out": "Reaches Tebyan",
        "ems.outSub": "Six HL7 messages, one per patient, carrying only the triage colour.",
        "ems.wait": "Play the call; the cause, the counts and the arrival time are taken from it.",
        "ems.chip": "{cause} \xB7 {injured} \xB7 {red} red \xB7 {yellow} yellow \xB7 {green} green \xB7 in {eta}",
        "ems.confirm": "Check the counts before sending",
        "ems.send": "Send the counts",
        "ems.sending": "Sending\u2026",
        "ems.sent": "The counts arrived: {n} accepted (AA). No name and no text left this side.",
        "ems.refused": "Refused: {reason}",
        "ems.row": "Message {i} of {total}",
        "ems.waiting": "Waiting to send",
        "ems.voices": "The voices are AI-generated (Gemini in Arabic, Piper in English) and the calls are simulated.",
        "risk.heat": "Chance of a shortfall over the next nine shifts",
        "risk.heatSub": "Each cell: the share of the 2,000 futures in which the roster is not enough. Other units join as rows.",
        "risk.unit": "ICU",
        "risk.now1": "Tonight",
        "risk.now1v": "{pct} \xB7 need {need} \xB7 roster {roster}",
        "risk.now2": "Decisions waiting",
        "risk.now2v|zero": "Nothing waiting",
        "risk.now2v|one": "1 request",
        "risk.now2v|two": "2 requests",
        "risk.now2v|few": "{n} requests",
        "risk.now2v|many": "{n} requests",
        "risk.now2v|other": "{n} requests",
        "risk.now3": "Latest signal",
        "risk.now3v": "{id} \xB7 {cause} \xB7 {injured}",
        "risk.none": "No signals yet",
        "req.title": "Nurse requests",
        "req.line": "{id} \xB7 {shift} \xB7 one extra nurse",
        "req.effect": "Odds now {a}, with the nurse {b}",
        "req.approve": "Approve",
        "req.decline": "Decline",
        "req.pending": "Waiting",
        "req.approved": "Approved",
        "req.declined": "Declined",
        "req.none": "No requests. The ICU charge nurse asks from the Tonight page.",
        "req.done": "{id}: {status}",
        "al.title": "Alerts",
        "al.line": "{shift} \xB7 {pct} (threshold {th})",
        "al.warn": "Warning",
        "al.urgent": "Urgent",
        "al.ack": "Acknowledge",
        "al.acked": "Acknowledged",
        "al.when": "Sent at {t} to nursing management \xB7 cause {cause}",
        "al.none": "No alerts: no shift within 24 hours reached the threshold.",
        "why.pick": "Shift",
        "why.up": "{item} raised the chance of a shortfall {when} by {n} points.",
        "why.down": "{item} cut the chance of a shortfall {when} by {n} points.",
        "why.flat": "No signal has moved {when} yet: the number is the baseline.",
        "why.whenTonight": "tonight",
        "why.when": "in the {when} shift",
        "why.points": "Chance of a shortfall, in points",
        "why.beds": "Beds at {level}",
        "why.base": "Baseline (no signals)",
        "why.inter": "Interaction",
        "why.total": "Now",
        "why.signal": "signal",
        "why.decision": "decision",
        "why.item.call": "{cause} call {id} \xB7 {injured}",
        "why.item.nurse": "Extra nurse {id}",
        "why.cause.FIRE": "The fire",
        "why.lead.call": "The {cause} call",
        "net.title": "Staffed beds likely to be free",
        "net.sub": "For each hospital: the reasonable range of free staffed beds (P10\u2013P80) and the P50 line, now and at +24, +48 and +72 h.",
        "net.far": "{min} min away",
        "net.here": "This ICU",
        "net.noFree": "No bed: {p}",
        "net.free": "Free (P50): {n}",
        "net.sugg": "Suggested transfer",
        "net.suggLine": "{n} to {to} \xB7 {min} min",
        "net.approve": "Approve the transfer",
        "net.decline": "Decline",
        "net.noSugg": "No transfer suggested now: this ICU needs no bed from elsewhere.",
        "net.rule": "No transfer without a yes. Every decision is logged.",
        "net.ems": "Routing the ambulance before it leaves the scene: a goal that needs Civil Defence; not built.",
        "net.legend": "Range P10\u2013P80 \xB7 P50 line \xB7 zero = no bed",
        "n.patients|one": "1 patient",
        "n.patients|two": "2 patients",
        "n.patients|few": "{n} patients",
        "n.patients|many": "{n} patients",
        "n.patients|other": "{n} patients",
        "tr.none": "No transfers yet.",
        "tr.line": "{id} \xB7 {n} to {to} \xB7 {min} min",
        "tr.approved": "Approved",
        "tr.declined": "Declined",
        "story.c1": "Each night Tebyan answers one question: are there enough nurses?",
        "story.c2": "The answer on top in one line, the reason under it",
        "story.c3": "Tebyan plays tonight many times before it answers: chances, not fixed counts",
        "story.c3b": "Tebyan played tonight 2,000 times before it answered",
        "story.c4": "An ambulance radio call comes in",
        "story.c5": "Only counts come out, no names. The crew checks, then sends",
        "story.c6": "The hospital got the call, and tonight\u2019s answer changed",
        "story.c7": "And here is why, in one sentence",
        "story.c8": "One action: request one more nurse",
        "story.c9": "Nearby hospitals on the Amman map: where the nearest free bed is",
        "story.c10": "If the data stops, Tebyan stops forecasting and says why",
        "story.c11": "Nursing approves, assigns a nurse, confirms",
        "story.c12": "Back to tonight: the answer now counts the approved nurse",
        "story.c13": "And no transfer without a person\u2019s yes",
        "story.c14": "Data back, forecast back",
        "story.end": "Enough nurses tonight? Tebyan answers before the shift starts",
        "story.note": "Simulation: fictional data and patients \xB7 synthetic voices",
        "story.pause": "Pause",
        "story.resume": "Resume",
        "story.skip": "Skip",
        "story.exit": "Exit",
        "wi.label": "A trial only: the plan does not change",
        "wi.call": "Add a call",
        "wi.noCall": "No call",
        "wi.nurse": "A nurse on a shift",
        "wi.minus": "Absent \u22121",
        "wi.zero": "No change",
        "wi.plus": "Extra +1",
        "wi.census": "Census now",
        "wi.out": "Risk per shift: now against the trial",
        "wi.now": "Now",
        "wi.trial": "Trial",
        "wi.change": "Change",
        "wi.need": "Need",
        "wi.points": "{d} points",
        "wi.view": "This role can only view: trials are for the ICU charge nurse and nursing management.",
        "wi.pick": "Choose a trial: a call, a nurse, or a census change.",
        "adm.effect": "What the roster covers against the futures, now",
        "adm.capacity": "Capacity (beds)",
        "adm.ratio": "Beds per nurse",
        "adm.rosterDay": "Roster 07:00",
        "adm.rosterEve": "Roster 15:00",
        "adm.rosterNight": "Roster 23:00",
        "adm.level": "Planning level",
        "adm.warn": "Warning threshold (%)",
        "adm.urgent": "Urgent threshold (%)",
        "adm.restore": "Restore the defaults",
        "adm.session": "A change recomputes this session only. The defaults bring back the demo's numbers exactly.",
        "adm.isDefault": "Default settings",
        "adm.changed": "Settings changed for this session",
        "adm.view": "This role can only view.",
        "adm.less": "Less",
        "adm.more": "More",
        "pl.timeline": "Every recompute, in milliseconds (last 50 events)",
        "pl.last": "Last recompute",
        "pl.futures": "Futures per shift",
        "pl.ms": "Compute time",
        "pl.feed": "Hakeem feed",
        "pl.version": "State version",
        "pl.mode": "Mode",
        "pl.tests": "Tests",
        "pl.testsV": "npm test at the last checkpoint: all passed (docs/NIGHT_LOG.md)",
        "pl.param": "Parameter",
        "pl.value": "Value",
        "pl.kind": "Kind",
        "pl.source": "Source",
        "pl.all": "All",
        "pl.hl7": "Recent HL7 messages",
        "pl.sims": "Simulators",
        "pl.orlist": "Send tomorrow's OR list",
        "pl.census": "Send a census update (1 in \xB7 2 out)",
        "pl.self": "This ICU",
        "pl.status": "Live \xB7 simulated",
        "pl.capacity": "Capacity {n} \xB7 now {now}",
        "pl.time": "Time",
        "pl.event": "Event",
        "pl.detail": "Details (counts only)",
        "pl.control": "Control ID",
        "pl.type": "Type",
        "pl.ack": "Answer",
        "br.title": "Shift briefing \xB7 {unit}",
        "br.shift": "Shift",
        "br.odds": "Chance the roster is not enough",
        "br.need": "Needed at {level} \xB7 on the roster",
        "br.range": "Reasonable range",
        "br.signals": "Signals",
        "br.decisions": "Decisions",
        "br.none": "None",
        "br.generated": "Generated at {t} \xB7 simulation: fictional data and patients",
        "br.print": "Print (A4)",
        "lg.amb": "Ambulance arrivals: how many of those reported actually arrive",
        "lg.or": "Operation cancellations: how many booked operations are cancelled",
        "lg.before": "Before learning (the prior)",
        "lg.after": "Now, after what was recorded",
        "lg.ambFacts": "Mean {pct} \xB7 calls {calls} \xB7 reported {rep} \xB7 arrived {arr}",
        "lg.orFacts": "Mean {pct} \xB7 lists {lists} \xB7 booked {booked} \xB7 cancelled {cancelled}",
        "lg.how": "Each record moves the curve: Tebyan learns from what happened; nobody tunes it by hand.",
        "in.calls": "Ambulance calls",
        "in.call": "{id} \xB7 {cause} \xB7 {injured} \xB7 in {eta}",
        "in.counts": "{red} red \xB7 {yellow} yellow \xB7 {green} green \xB7 {aa} AA",
        "in.arrived": "{n} of {total} arrived",
        "in.record": "Record arrivals",
        "in.lists": "OR lists",
        "in.list": "{id} \xB7 {n} operations booked",
        "in.cancelled": "{n} of {total} cancelled",
        "in.recordCancel": "Record cancellations",
        "in.census": "Census updates",
        "in.batch": "{id} \xB7 {a} in \xB7 {d} out \xB7 {aa} AA",
        "in.none": "No signals yet.",
        "or.script": "Tomorrow's booked operations (Hakeem simulator)",
        "or.op": "{type} \xB7 {start} \xB7 {min} min",
        "or.learned": "Cancellation odds Tebyan has learned: {pct}",
        "cs.now": "Patients now: {n} (start {base}, {a} in, {d} out, {t} transferred)",
        "us.accounts": "Fictional accounts (IDs, no names)",
        "us.matrix": "Access matrix (config/rbac.json)",
        "us.page": "Page",
        "net.done": "{status} \xB7 {id}: {n} to {to} \xB7 {min} min. The decision is in the audit log.",
        "stale.badge": "Stale data \xB7 last update {t}",
        "state.offline": "Offline: the Tebyan server is not reachable",
        "state.notYet": "No data received yet.",
        "menu.switch": "Switch role",
        "menu.density": "Density",
        "menu.comfortable": "Comfortable",
        "menu.compact": "Compact",
        "meta.updated": "Updated {t}",
        "meta.source": "Hakeem \xB7 HL7 \xB7 simulation",
        "delta.points|zero": "{d} points",
        "delta.points|one": "{d} point",
        "delta.points|two": "{d} points",
        "delta.points|few": "{d} points",
        "delta.points|many": "{d} points",
        "delta.points|other": "{d} points",
        "dist.series": "Nights",
        "dist.short1": "{nurses} not enough",
        "dist.short2": "Not even with a {ord} nurse",
        "dc.kicker": "Decision \xB7 {when}",
        "dc.q.ask": "Request a {ord} nurse for tonight?",
        "dc.q.ok": "Tonight's roster is enough \xB7 no decision needed",
        "dc.q.pending": "A {ord} nurse was requested ({id}) \xB7 waiting for nursing management",
        "dc.q.approved": "Nursing management approved {id} \xB7 {nurses} on tonight's roster",
        "dc.q.request": "{id}: a {ord} nurse for tonight's shift. Approve?",
        "dc.q.noRequest": "Tonight is a nurse short \xB7 no request yet from the charge nurse",
        "dc.q.move": "Move {n} to {to} tonight? \xB7 {min} min",
        "dc.q.noMove": "No transfer suggestion now",
        "dc.reason": "Chance that {nurses} won't be enough tonight: {*pct}",
        "dc.k.reason": "Reason",
        "dc.k.why": "Suggestion",
        "dc.k.data": "Data used",
        "dc.k.range": "Uncertainty",
        "dc.data": "{census} in the unit now \xB7 {roster} on the roster \xB7 {signals}",
        "dc.signals": "Civil Defence calls: {ids}",
        "dc.signals.none": "no calls",
        "dc.range": "{range} beds in 80% of nights (P10\u2013P90)",
        "dc.opts": "The options and their effect on tonight's odds",
        "dc.opt.none": "Do nothing",
        "dc.opt.nurse": "A {ord} nurse tonight",
        "dc.opt.move": "Move one patient out tonight",
        "dc.rec": "Suggested",
        "dc.approve.ask": "Request the nurse",
        "dc.decline.later": "Not now",
        "dc.approve": "Approve",
        "dc.decline": "Decline",
        "dc.approve.move": "Approve the transfer",
        "dc.owner": "The decision belongs to the person responsible \xB7 every decision is logged",
        "dc.why.role": "This decision belongs to: {role}",
        "dc.why.pending": "The request is waiting for nursing management",
        "dc.why.none": "Nothing needs a decision tonight",
        "dc.why.noRequest": "No request is waiting for this shift",
        "dc.why.noMove": "There is no transfer suggestion now",
        "dc.done.logged": "The decision is in the audit log",
        "dc.logged": "Decision logged in the audit log",
        "signin.big": "2,000",
        "signin.unit": "possible futures for every shift",
        "signin.sub": "Counts only, no names: from Hakeem and from Civil Defence calls.",
        "al.open": "Details",
        "al.panel": "Alert {id}",
        "al.k.shift": "Shift",
        "al.k.odds": "Chance of a shortfall",
        "al.k.threshold": "Threshold",
        "al.k.at": "Sent at",
        "al.k.to": "To",
        "al.k.cause": "Latest signal",
        "al.k.state": "State",
        "al.open.state": "Not acknowledged yet",
        "al.close": "Close",
        "busy.send": "Sending\u2026",
        "busy.save": "Saving\u2026",
        "src.link": "Where the numbers come from",
        "pct.over": "more than 99.5% in the simulation",
        "chg.pair": "{before} \u2192 {now}",
        "chg.tiny": "changed by less than one point",
        "chg.none": "no change",
        "state.retry": "Try again",
        "state.failed": "This page could not load.",
        "page.myrequests.name": "My requests",
        "page.myrequests.purpose": "The nurse requests you sent, with their steps: cancel before confirmation, record the start of the shift after it.",
        "page.capacity.name": "Capacity and census",
        "page.capacity.purpose": "Patients now, in, out and transferred, the planned outs, against capacity and staffed beds.",
        "act.ems-sent": "update or cancel a call",
        "act.requests:assign": "assign a nurse to a request",
        "act.requests:confirm": "confirm an assignment",
        "act.requests:start": "record the start of the shift",
        "act.requests:cancel": "cancel a request",
        "act.transfers": "move a transfer to its next stage",
        "sh.title": "{page} \xB7 Tebyan \xB7 simulation",
        "sh.title.gate": "Tebyan \xB7 simulation mode",
        "sh.skip": "Skip to content",
        "sh.nav": "This role's pages",
        "sh.org.ems": "Civil Defence EMS",
        "sh.org.to": "Receiving hospital: {h}",
        "sh.org.platform": "Tebyan platform",
        "sh.org.all": "All hospitals",
        "sh.shift": "Shift: {label}",
        "sh.shift.span": "Shift: {label} \xB7 {span}",
        "sh.t.scenario": "Scenario time",
        "sh.t.engine": "Last engine run",
        "sh.t.data": "Last data received",
        "sh.t.none": "Not yet",
        "sh.t.noData": "None yet",
        "sh.t.sim": "The simulation clock, not real time",
        "sh.t.real": "Real date and time",
        "sh.acc.role": "Role",
        "sh.acc.hospital": "Organisation",
        "sh.acc.lang": "Language",
        "sh.demo": "Role demo \xB7 simulation",
        "sh.demo.tools": "Demo tools",
        "sh.demo.role": "Role: {role}",
        "sh.demo.roles": "Switch role",
        "sh.loading": "Loading this role's data\u2026",
        "sh.roles.pages": "Its pages",
        "act.audit": "read the audit log",
        "tn.ctx.data": "Last data received {t}",
        "tn.ctx.nodata": "No new data \xB7 last computed {t}",
        "tn.ctx.tonight": "Tonight \xB7 {weekday} {date}",
        "tn.answer.need|one": "Tonight's shift needs one more nurse",
        "tn.answer.need|two": "Tonight's shift needs two more nurses",
        "tn.answer.need|few": "Tonight's shift needs {n} more nurses",
        "tn.answer.need|many": "Tonight's shift needs {n} more nurses",
        "tn.answer.need|other": "Tonight's shift needs {n} more nurses",
        "tn.answer.ok": "Tonight's roster is enough",
        "tn.why.call": "Call ({cause}): {injured}, arriving in {min}",
        "tn.why.none": "No calls tonight \xB7 the number comes from the census, the roster and the OR lists",
        "tn.why.pair": "{pair} after {change}",
        "tn.why.open": "Why did the number change?",
        "tn.why.signal": "Signal {id}",
        "tn.change.other": "the last update",
        "tn.panel.head": "ICU shift",
        "tn.shift.night": "Night shift",
        "tn.shift.day": "Day shift",
        "tn.shift.eve": "Evening shift",
        "tn.need": "Needed",
        "tn.roster": "Scheduled",
        "tn.gap.none": "No gap: the roster covers {plan}.",
        "tn.gap|one": "Gap {*gap}: one nurse short of {plan}.",
        "tn.gap|two": "Gap {*gap}: nurses short of {plan}.",
        "tn.gap|few": "Gap {*gap}: nurses short of {plan}.",
        "tn.gap|many": "Gap {*gap}: nurses short of {plan}.",
        "tn.gap|other": "Gap {*gap}: nurses short of {plan}.",
        "tn.plan.P75": "a plan that is enough on 3 of 4 possible nights",
        "tn.plan.P80": "a plan that is enough on 8 of 10 possible nights",
        "tn.plan.P90": "a plan that is enough on 9 of 10 possible nights",
        "tn.risk": "Shortage risk",
        "tn.after": "With one more nurse",
        "tn.after.planned": "If the assignment is confirmed",
        "tn.act.ask": "Request one more nurse",
        "tn.req.pending": "{id} \xB7 waiting for nursing management",
        "tn.req.approved": "{id} \xB7 approved \xB7 planned, waiting for a nurse to be assigned",
        "tn.req.assigned": "{id} \xB7 {nurse} assigned \xB7 planned, waiting for confirmation",
        "tn.req.confirmed": "{id} \xB7 assignment confirmed \xB7 {nurse}",
        "tn.req.on_shift": "{id} \xB7 {nurse} is on shift",
        "tn.req.declined": "{id} \xB7 nursing management declined the request",
        "tn.req.cancelled": "{id} \xB7 the request was cancelled",
        "tn.nurse.any": "a nurse",
        "tn.none": "No decision needed tonight",
        "tn.floor.now": "Now",
        "tn.floor.tonight": "Tonight \xB7 forecast",
        "tn.floor.view": "What the plan shows",
        "tn.floor.table": "Show as a table",
        "tn.floor.cap.tonight": "{when} \xB7 the chance each bed is needed",
        "tn.floor.cap.now": "Now \xB7 {shift} \xB7 {census} in the unit \xB7 {nurses} on shift",
        "tn.floor.nonow": "The unit's current state has not arrived yet",
        "tn.floor.aria": "ICU floor plan \xB7 {n}",
        "tn.bed.aria": "Bed {n}: chance it is needed tonight {pct}, {cover}",
        "tn.bed.ariaNow": "Bed {n}: {occ}, {cover}",
        "tn.cover.covered": "covered by a nurse",
        "tn.cover.planned": "a planned nurse",
        "tn.cover.short": "no nurse",
        "tn.occ.occupied": "occupied now",
        "tn.occ.free": "free",
        "tn.bed.occ": "Occupied",
        "tn.nurse.uncovered": "No nurse",
        "tn.nurse.planned": "Planned",
        "tn.nurse.confirmed": "Confirmed",
        "tn.nurse.aria": "Nurse {n}: beds {range} \xB7 {kind}",
        "tn.nurse.ariaNone": "No nurse: beds {range}",
        "tn.key.title": "Key",
        "tn.key.bed": "ICU bed",
        "tn.key.wall": "Wall",
        "tn.key.door": "Door",
        "tn.key.covered": "Bed covered by a nurse",
        "tn.key.short": "Bed with no nurse",
        "tn.key.planned": "Nurse planned, awaiting confirmation",
        "tn.key.occupied": "Bed occupied now",
        "tn.key.free": "Free bed",
        "tn.key.scale": "Chance a bed is needed tonight",
        "tn.key.lo": "0%",
        "tn.key.hi": "100%",
        "tn.key.rank": "Bed number = its rank by need (as in \u201Cif we need 17 beds\u201D), not a specific bed or patient",
        "tn.tbl.caption": "The chance each bed is needed tonight, and who covers it",
        "tn.tbl.captionNow": "The beds now, and who covers them",
        "tn.tbl.bed": "Bed",
        "tn.tbl.odds": "Chance needed",
        "tn.tbl.state": "Now",
        "tn.tbl.cover": "Nurse",
        "tn.next.title": "The shifts in the next 72 hours",
        "tn.next.sub": "The shortage risk of each shift, in time order",
        "tn.next.top": "Highest risk",
        "tn.next.ask": "Request a nurse",
        "tn.next.open": "Details",
        "tn.next.req.pending": "{id} \xB7 waiting",
        "tn.next.req.approved": "{id} \xB7 planned",
        "tn.next.req.assigned": "{id} \xB7 planned",
        "tn.next.req.confirmed": "{id} \xB7 confirmed",
        "tn.next.req.on_shift": "{id} \xB7 on shift",
        "tn.next.req.declined": "{id} \xB7 declined",
        "tn.next.req.cancelled": "{id} \xB7 cancelled",
        "tn.details": "Details: {n} possible nights and where the numbers come from",
        "tn.details.p80": "{level} = {beds}: {plan}, so {need} on the shift.",
        "tn.whyp.title": "Why the number changed",
        "tn.al.warning": "Alert",
        "tn.al.critical": "Urgent alert",
        "tn.al.line": "{shift} \xB7 shortage risk {now} \xB7 at the alert {at}",
        "tn.al.status.new": "New",
        "tn.al.status.ongoing": "Ongoing",
        "tn.al.status.rising": "Rising",
        "tn.al.status.falling": "Falling",
        "tn.al.status.closed": "Closed",
        "tn.al.owner": "Nursing management alerted {t}",
        "tn.al.acked": "Nursing management acknowledged {t}",
        "tn.h72.table": "Table",
        "tn.h72.today": "Today",
        "tn.h72.ask": "Request a nurse for this shift",
        "tn.h72.risk": "Open the risk view for this shift",
        "tn.h72.noneed": "There is no gap in this shift",
        "tn.h72.paths": "{n} of {total} futures",
        "tn.h72.th.shift": "Shift",
        "tn.h72.th.range": "Reasonable range (P10\u2013P90)",
        "tn.h72.th.staffed": "Roster covers",
        "tn.h72.th.need": "Needed \xB7 scheduled",
        "tn.h72.th.risk": "Shortage risk",
        "tn.h72.tableCap": "The shifts in the next 72 hours: beds, nurses and the shortage risk",
        "tn.issued": "Forecast issued {t}",
        "nb.shift": "{weekday} {date} \xB7 {time}",
        "nb.shift.tonight": "Tonight \xB7 {weekday} {date} \xB7 {time}",
        "nb.shift.short": "{weekday} {date} \xB7 {time}",
        "nb.started": "started",
        "nb.in": "in {t} h",
        "nb.issued": "Forecast issued {t} \xB7 {s}",
        "nb.issued.scen": "Scenario time: {s}",
        "nb.cond": "conditional on execution",
        "nb.sim": "simulated",
        "nb.step.pending": "Request",
        "nb.step.approved": "Approval",
        "nb.step.assigned": "Qualified nurse assigned",
        "nb.step.confirmed": "Assignment confirmed",
        "nb.step.on_shift": "Shift started",
        "nb.req.st.pending": "Waiting for approval",
        "nb.req.st.approved": "Approved \xB7 waiting for a nurse",
        "nb.req.st.assigned": "Nurse assigned \xB7 waiting for confirmation",
        "nb.req.st.confirmed": "Assignment confirmed",
        "nb.req.st.on_shift": "On shift",
        "nb.req.st.declined": "Declined",
        "nb.req.st.cancelled": "Cancelled",
        "nb.req.h.pending": "Requested",
        "nb.req.h.approved": "Approved",
        "nb.req.h.assigned": "Nurse assigned",
        "nb.req.h.confirmed": "Assignment confirmed",
        "nb.req.h.on_shift": "Started the shift",
        "nb.req.h.declined": "Declined",
        "nb.req.h.cancelled": "Cancelled",
        "nb.next": "Next: {step} \xB7 {role}",
        "nb.eff.pending": "Lowers the shortfall risk from {*now} to {*plus}",
        "nb.eff.now": "Risk now {*now}",
        "nb.eff.planned": "Confirmed risk {*now} \xB7 {*planned} if the assignment is confirmed (planned)",
        "nb.eff.confirmed": "Risk now {*now} \xB7 {roster} confirmed on the roster",
        "nb.act.approve": "Approve",
        "nb.act.decline": "Decline",
        "nb.act.assign": "Assign the nurse",
        "nb.act.confirm": "Confirm the assignment",
        "nb.act.start": "Start the shift",
        "nb.act.cancel": "Cancel the request",
        "nb.why.noNurse": "No qualified nurse is free for this shift",
        "nb.why.onShift": "Already on this shift",
        "nb.pick": "Choose a qualified nurse for {id}",
        "nb.assign.title": "Assign a nurse \xB7 {id}",
        "nb.req.from": "From {who} \xB7 {unit}",
        "nb.req.starts": "starts",
        "nb.req.reason": "Reason: {r}",
        "nb.req.nurse": "Nurse:",
        "nb.al.sev.warning": "Warning",
        "nb.al.sev.critical": "Urgent",
        "nb.al.st.new": "New",
        "nb.al.st.ongoing": "Ongoing",
        "nb.al.st.rising": "Rising",
        "nb.al.st.falling": "Falling",
        "nb.al.st.closed": "Closed",
        "nb.al.now": "now",
        "nb.al.below": "below the threshold",
        "nb.al.closedAt": "Closed {t}",
        "nb.al.since": "Since {t}",
        "nb.al.acked": "Seen by {role} \xB7 {t}",
        "nb.al.cause": "Cause: {c}",
        "nb.al.policy": "Policy: a warning when the shortfall odds reach {warn}, urgent from {urgent}, for every shift within {h} hours. Re-evaluated after every input; an alert closes when the odds fall back under the threshold.",
        "nb.al.sub": "Each alert's status, with its risk at trigger and now. Closed ones at the bottom.",
        "nb.al.none": "No alerts: no shift within 72 hours reached the threshold.",
        "nb.al.h.state": "Status",
        "nb.al.h.shift": "Shift",
        "nb.al.h.trigger": "At trigger",
        "nb.al.h.now": "Now",
        "nb.al.h.hist": "History",
        "nb.al.h.owner": "Owner",
        "nb.al.h.act": "Action",
        "nb.risk.title": "The nine shifts, riskiest first",
        "nb.risk.sub": "Risk: the odds that the confirmed nurses on the roster are not enough, out of {n} possible futures. Need at the planning level.",
        "nb.risk.h.shift": "Shift",
        "nb.risk.h.p": "Shortfall odds",
        "nb.risk.h.need": "Need \xB7 confirmed",
        "nb.risk.h.start": "Starts",
        "nb.risk.h.open": "Open",
        "nb.risk.need": "{need} \xB7 {roster}",
        "nb.risk.planned": "Planned: {roster} \xB7 {pct}",
        "nb.open.title": "Requests waiting for a step",
        "nb.open.sub": "Approve \u2192 assign a qualified nurse \u2192 confirm. Approval raises planned coverage only; confirmation raises confirmed coverage.",
        "nb.open.all": "All requests",
        "nb.open.none": "No open requests. The ICU charge nurse asks from the Tonight page.",
        "nb.rq.title": "All requests",
        "nb.rq.sub": "Newest first. Each step with its time and who took it.",
        "nb.rq.h.id": "ID",
        "nb.rq.h.who": "Requester \xB7 unit",
        "nb.rq.h.shift": "Shift",
        "nb.rq.h.count": "Count",
        "nb.rq.h.reason": "Reason",
        "nb.rq.h.owner": "Owner",
        "nb.rq.h.time": "Time",
        "nb.rq.h.status": "Status and history",
        "nb.rq.h.act": "Action",
        "nb.mine.title": "This unit's requests",
        "nb.mine.sub": "Each request with its steps. Cancel before the assignment is confirmed; record the start of the shift once it is.",
        "nb.mine.none": "No requests yet. Ask for a nurse from the Tonight page.",
        "nb.net.sub": "Free staffed beds: now (known), then in 24, 48 and 72 hours (P50, with the P10\u2013P80 range under it). Sort by pressing a column heading.",
        "nb.net.def.nofree": "Chance of no bed (network): the share of futures in which every staffed bed is taken at the start of the shift, so there is no room for a new patient.",
        "nb.net.def.short": "Chance of a nursing shortfall (ICU): the share of futures in which the patients need more beds than the nurses on the roster cover. The first also counts an exactly full unit, so it is always higher or equal.",
        "nb.net.def.range": "The range here is P10\u2013P80 because P80 is the planning level: its low end is what stays free if the need comes in at the plan. The ICU's 72-hour page shows P10\u2013P90 (8 in 10 likely nights) because it describes the need itself.",
        "nb.net.h.hosp": "Hospital",
        "nb.net.h.now": "Free now",
        "nb.net.h.nofree": "No bed in 24 h",
        "nb.net.h.travel": "Travel",
        "nb.net.h.census": "Patients \xB7 capacity",
        "nb.net.id": "Fictional hospital {id}",
        "nb.net.ofStaffed": "of {n} staffed",
        "nb.net.census": "{n} / {cap}",
        "nb.net.range": "{lo} to {hi}",
        "nb.net.charts": "Free beds per hospital, on one axis",
        "nb.net.chartsSub": "The axis: free staffed beds; below zero is a shortfall. The number above each point is P50.",
        "nb.net.alt": "The table above holds the same numbers.",
        "nb.net.x.now": "Now",
        "nb.net.x.h": "+{h} h",
        "nb.net.lg.band": "Range P10\u2013P80",
        "nb.net.lg.p50": "P50",
        "nb.net.lg.zero": "0 = no free bed",
        "nb.tr.title": "{n} to {to} \xB7 {min} min",
        "nb.tr.st.proposed": "Proposed",
        "nb.tr.st.awaiting_receiver": "Waiting for the receiving hospital",
        "nb.tr.st.accepted": "Accepted, bed reserved",
        "nb.tr.st.awaiting_transport": "Waiting for transport",
        "nb.tr.st.departed": "Departed",
        "nb.tr.st.arrived": "Arrived",
        "nb.tr.st.complete": "Complete",
        "nb.tr.st.cancelled": "Cancelled",
        "nb.tr.do.awaiting_receiver": "Send to the receiving hospital",
        "nb.tr.do.accepted": "Record the receiving hospital's acceptance",
        "nb.tr.do.awaiting_transport": "Request transport",
        "nb.tr.do.departed": "Record the departure",
        "nb.tr.do.arrived": "Record the arrival",
        "nb.tr.do.complete": "Close the transfer",
        "nb.tr.receiver": "Receiving hospital (simulated)",
        "nb.tr.cond": "The census has not changed yet: it changes at \xABdeparted\xBB. The effect now is planned, conditional on execution.",
        "nb.tr.simNote": "Acceptance and arrival are the receiving hospital's steps; in this demo they are simulated.",
        "nb.tr.sim": "Receiving hospital's step \xB7 simulated",
        "nb.tr.cancel": "Cancel the transfer",
        "nb.tr.history": "History",
        "nb.tr.census": "Census now",
        "nb.tr.plannedOut": "Planned out",
        "nb.tr.rule": "The census changes only at \xABdeparted\xBB. No transfer without a yes; every step is logged.",
        "nb.tr.none": "No transfers yet. Transfer suggestions appear on the Network page.",
        "nb.cap.title": "Census and capacity now",
        "nb.cap.sub": "The counts as received from Hakeem (simulation). No forecast here: the forecast is on the Network page.",
        "nb.cap.now": "Patients now",
        "nb.cap.base": "At the start of the demo",
        "nb.cap.in": "Admitted",
        "nb.cap.out": "Discharged",
        "nb.cap.moved": "Transferred out",
        "nb.cap.planned": "Planned out by transfer",
        "nb.cap.capacity": "Capacity (beds)",
        "nb.cap.staffed": "Staffed beds now",
        "nb.cap.shift": "{label} \xB7 {roster}",
        "nb.cap.free": "Free staffed beds now",
        "nb.cap.batches": "Census updates from Hakeem",
        "nb.cap.noBatch": "No census update received yet.",
        "nb.cap.h.id": "Batch",
        "nb.cap.h.at": "Received",
        "nb.cap.h.in": "In",
        "nb.cap.h.out": "Out",
        "nb.cap.note": "The census changes only when a transfer reaches \xABdeparted\xBB; before that it is conditional.",
        "nb.cap.lg.occ": "Occupied",
        "nb.cap.lg.free": "Free, staffed",
        "nb.cap.lg.unstaffed": "No nurse",
        "nb.cap.lg.planned": "Planned out",
        "nb.wi.shift": "Shift",
        "nb.wi.minus": "A nurse absent: one nurse fewer on the roster",
        "nb.wi.plus": "An extra nurse: one more nurse on the roster",
        "nb.wi.census.m": "Lower the census: {n} fewer",
        "nb.wi.census.p": "Raise the census: {n} more",
        "nb.wi.census.z": "Census unchanged",
        "nb.wi.h.shift": "Shift",
        "em.pick.call": "Pick a call",
        "em.pick.lang": "Call language",
        "em.start.ready": "Not started yet. Press Play the call.",
        "em.start.at": "Call started {time}",
        "em.pause": "Pause",
        "em.resume": "Resume",
        "em.replay": "Replay",
        "em.words": "The call, word by word with the voice",
        "em.review.wait": "The counts appear here once the call has been heard.",
        "em.review.reading": "The parser is reading the counts from the call\u2026",
        "em.update.title": "Updating the call",
        "em.update.note": "An update cancels {id} and sends a call with the new counts in its place.",
        "em.f.cause": "Cause",
        "em.f.red": "Red \xB7 critical",
        "em.f.yellow": "Yellow \xB7 moderate",
        "em.f.green": "Green \xB7 minor",
        "em.f.total": "Total, as said on the radio",
        "em.f.eta_min": "Arriving in",
        "em.hospital.demo": "The demo hospital",
        "em.dec.red": "One fewer red",
        "em.inc.red": "One more red",
        "em.dec.yellow": "One fewer yellow",
        "em.inc.yellow": "One more yellow",
        "em.dec.green": "One fewer green",
        "em.inc.green": "One more green",
        "em.dec.total": "Lower the total",
        "em.inc.total": "Raise the total",
        "em.why.min": "Not below zero.",
        "em.why.max": "60 is the most per field.",
        "em.sum.off": "The total is {total}, but the colours are {red} + {yellow} + {green}. Fix one of them before sending.",
        "em.privacy": "Only the counts reach the hospital",
        "em.update.send": "Send the update",
        "em.back": "Back",
        "em.why.play": "Play the call first, so the parser can read the counts from it.",
        "em.why.counts": "Each count must be from 0 to 60.",
        "em.why.sum": "The total does not equal the three colours.",
        "em.why.none": "Enter at least one injured person.",
        "em.why.cause": "Pick the cause.",
        "em.why.eta": "Pick the arrival time.",
        "em.why.unsure": "Check these first: {fields}.",
        "em.why.receiver": "The hospital is not accepting calls now.",
        "em.why.sent": "The call was sent. To change the counts, press Update the call.",
        "em.ack": "The hospital received the call \xB7 {time}",
        "em.ack.wait": "Waiting for the hospital to receive it\u2026",
        "em.eta.in": "in {eta}",
        "em.replaces": "Replaces {id}",
        "em.update": "Update the call",
        "em.cancel": "Cancel the call",
        "em.new": "Another new call",
        "em.cancel.q": "Call {id} will be cancelled and taken out of the hospital's forecast. Sure?",
        "em.cancel.yes": "Yes, cancel the call",
        "em.cancelled.line": "Call {id} was cancelled and taken out of the hospital's forecast.",
        "em.status.active": "Active",
        "em.status.cancelled": "Cancelled",
        "em.status.replaced": "Replaced by {id}",
        "em.sent.h": "Your calls to the hospital",
        "em.sent.none": "No calls sent yet. Start from New call.",
        "em.sent.title": "{cause} \xB7 {injured} \xB7 in {eta}",
        "em.sent.at": "Sent {time}",
        "em.sent.ack": "Hospital received {time}",
        "em.sent.ackWait": "Not fully received yet",
        "em.sent.cancelledAt": "Cancelled {time}",
        "em.sent.edit": "Update",
        "em.sent.cancel": "Cancel",
        "em.in.callsSub": "Every call changed the forecast. Once the injured are in, record how many actually arrived: that is how Tebyan learns how reliable calls are.",
        "em.in.received": "Call received {time}",
        "em.in.arrivedQ": "How many of {total} arrived?",
        "em.in.dec": "One fewer arrived",
        "em.in.inc": "One more arrived",
        "em.in.gone": "No arrivals expected",
        "em.or.title": "OR lists from Hakeem",
        "em.or.sub": "Tomorrow's booked operations; some may need an ICU bed. Record how many were actually cancelled.",
        "em.or.recv": "Received {time}",
        "em.or.field": "Operations cancelled, out of {total}",
        "em.or.pick": "No number picked yet.",
        "em.or.confirm|one": "You will record {n} of 1 operation as cancelled",
        "em.or.confirm|two": "You will record {n} of two operations as cancelled",
        "em.or.confirm|few": "You will record {n} of {total} operations as cancelled",
        "em.or.confirm|many": "You will record {n} of {total} operations as cancelled",
        "em.or.confirm|other": "You will record {n} of {total} operations as cancelled",
        "em.or.save": "Save",
        "em.or.why": "Pick how many were cancelled first.",
        "em.or.doneAt": "Recorded {time}",
        "em.or.fix": "Correct the count",
        "em.or.fixField": "The right number, out of {total}",
        "em.or.fixNow": "Recorded now: {n} of {total}",
        "em.or.reason": "Reason for the correction",
        "em.or.r.entry_error": "Entry error",
        "em.or.r.or_update": "Update from the operating theatre",
        "em.or.r.late_cancel": "Late cancellation",
        "em.or.fixConfirm": "You will correct the cancellations from {from} to {to} of {total} \xB7 reason: {reason}",
        "em.or.fixSave": "Save the correction",
        "em.or.fixWhy": "Pick the right number and the reason first.",
        "em.or.fixSame": "That is the number recorded now.",
        "em.or.history": "Corrections",
        "em.or.histRow": "{time} \xB7 from {from} to {to} \xB7 {reason}",
        "em.or.none": "No OR lists yet.",
        "ap.none": "Nothing yet.",
        "ap.what": "Item",
        "ap.value": "Value",
        "ap.was": "in use now {v}",
        "ap.atMin": "This is the lowest value allowed.",
        "ap.atMax": "This is the highest value allowed.",
        "ap.viewOnly": "This role can view only, not change.",
        "ap.thisHospital": "This hospital",
        "ap.un.now": "Shift now: {shift} \xB7 {nurses} on the roster \xB7 {beds} covered",
        "ap.un.settings": "Capacity and rosters",
        "ap.un.draft": "A change not applied yet: check its effect on the shifts, then apply it.",
        "ap.un.applied": "These are the values in use now. Change any of them to see the effect before applying it.",
        "ap.un.less.capacity": "One bed less capacity",
        "ap.un.more.capacity": "One bed more capacity",
        "ap.un.less.ratio": "Fewer beds per nurse",
        "ap.un.more.ratio": "More beds per nurse",
        "ap.un.less.rosterDay": "One nurse fewer on the 07:00 roster",
        "ap.un.more.rosterDay": "One nurse more on the 07:00 roster",
        "ap.un.less.rosterEve": "One nurse fewer on the 15:00 roster",
        "ap.un.more.rosterEve": "One nurse more on the 15:00 roster",
        "ap.un.less.rosterNight": "One nurse fewer on the 23:00 roster",
        "ap.un.more.rosterNight": "One nurse more on the 23:00 roster",
        "ap.un.isDefault": "The settings are already the defaults.",
        "ap.un.effect": "The change on every shift (preview, not applied)",
        "ap.un.shifts": "The coming shifts, with their dates",
        "ap.un.effectNote": "Each value: before \u2192 after the change, from the same futures.",
        "ap.un.changes|zero": "No shift of {total} changes. Each value: before \u2192 after.",
        "ap.un.changes|one": "1 of {total} shifts changes. Each value: before \u2192 after.",
        "ap.un.changes|two": "2 of {total} shifts change. Each value: before \u2192 after.",
        "ap.un.changes|few": "{n} of {total} shifts change. Each value: before \u2192 after.",
        "ap.un.changes|many": "{n} of {total} shifts change. Each value: before \u2192 after.",
        "ap.un.changes|other": "{n} of {total} shifts change. Each value: before \u2192 after.",
        "ap.un.shiftsNote": "Roster, covered beds, need and shortfall odds for each shift, as they are now.",
        "ap.un.noPreview": "The preview is not available now.",
        "ap.un.loading": "Working out the effect on the shifts\u2026",
        "ap.un.shift": "Shift",
        "ap.un.roster": "Rostered",
        "ap.un.staffed": "Covered beds",
        "ap.un.need": "Needed at the planning level",
        "ap.un.risk": "Shortfall odds",
        "ap.un.apply": "Apply the change",
        "ap.un.undo": "Undo",
        "ap.un.fix": "Adjust the values first: the server does not accept this change.",
        "ap.pl.level": "Planning level",
        "ap.pl.levelSub": "How many of the possible nights the plan must cover. A higher level means more nurses on the roster.",
        "ap.pl.choose": "Choose the level",
        "ap.pl.current": "current",
        "ap.pl.p75": "A plan that is enough on 3 of every 4 possible nights",
        "ap.pl.p80": "A plan that is enough on 8 of every 10 possible nights",
        "ap.pl.p90": "A plan that is enough on 9 of every 10 possible nights",
        "ap.pl.same": "The level in use now",
        "ap.pl.changes|zero": "Changes the need on no shift",
        "ap.pl.changes|one": "Changes the need on 1 of the 9 shifts",
        "ap.pl.changes|two": "Changes the need on 2 of the 9 shifts",
        "ap.pl.changes|few": "Changes the need on {n} of the 9 shifts",
        "ap.pl.changes|many": "Changes the need on {n} of the 9 shifts",
        "ap.pl.changes|other": "Changes the need on {n} of the 9 shifts",
        "ap.pl.noChange": "Changes the need on no shift",
        "ap.pl.noPreview": "No preview right now",
        "ap.pl.save": "Save the planning level {level}",
        "ap.pl.alerts": "Alert thresholds",
        "ap.pl.policy": "Nursing management is alerted when the shortfall odds of any shift within 72 hours reach {warn}%, and urgently at {urgent}%.",
        "ap.pl.less.warn": "Lower the warning threshold by 5 points",
        "ap.pl.more.warn": "Raise the warning threshold by 5 points",
        "ap.pl.less.urgent": "Lower the urgent threshold by 5 points",
        "ap.pl.more.urgent": "Raise the urgent threshold by 5 points",
        "ap.pl.saveTh": "Save the thresholds",
        "ap.us.session": "The accounts are fictional (IDs, no names). A role change or a deactivation holds for this session only; a reset puts them back.",
        "ap.us.search": "Search by account ID or role",
        "ap.us.status": "Status",
        "ap.us.show.all": "All",
        "ap.us.show.active": "Active",
        "ap.us.show.inactive": "Deactivated",
        "ap.us.notYet": "The accounts have not arrived from the server yet.",
        "ap.us.count": "Showing {n} of {total}",
        "ap.us.id": "Account",
        "ap.us.role": "Role",
        "ap.us.hospital": "Hospital",
        "ap.us.statusCol": "Status",
        "ap.us.change": "Change the role",
        "ap.us.access": "Access",
        "ap.us.roleOf": "New role for account {id}",
        "ap.us.apply": "Change",
        "ap.us.pickFirst": "Pick a different role first.",
        "ap.us.changed": "changed this session",
        "ap.us.noMatch": "No account matches the search.",
        "ap.us.none": "No accounts.",
        "ap.us.matrix": "Access matrix",
        "ap.us.matrixNote": "What each role can do on each page, as the server enforces it on every request.",
        "ap.us.active": "Active",
        "ap.us.inactive": "Deactivated",
        "ap.us.deactivate": "Deactivate",
        "ap.us.activate": "Activate",
        "ap.h.states": "The system now",
        "ap.h.notYet": "The health data has not arrived from the server yet.",
        "ap.h.svc.ok": "The service is running",
        "ap.h.svc.bad": "The service is not running",
        "ap.h.svc.okD": "The server answers requests",
        "ap.h.svc.badD": "The server does not answer as it should",
        "ap.h.data.ok": "The data is fresh",
        "ap.h.data.bad": "The data is not fresh",
        "ap.h.data.at": "Last data received: {t}",
        "ap.h.data.none": "The Hakeem feed is connected; no messages yet in this session, so the numbers are from the scenario start.",
        "ap.h.eng.ok": "The engine can produce a forecast",
        "ap.h.eng.bad": "The engine cannot produce a forecast",
        "ap.h.eng.d": "Last run: {ms} \xB7 {n} futures",
        "ap.h.eng.none": "No valid run now: the Hakeem feed is cut or has not started.",
        "ap.h.ok": "OK",
        "ap.h.down": "Down",
        "ap.h.stale": "Stale",
        "ap.h.info": "Versions and times",
        "ap.h.ms": "Engine run time (measured)",
        "ap.h.futures": "Futures per run",
        "ap.h.app": "App version",
        "ap.h.model": "Model version",
        "ap.h.engineAt": "Last engine run",
        "ap.h.dataAt": "Last data received",
        "ap.h.mode": "Mode",
        "ap.h.sim": "Simulation: fictional data and patients",
        "ap.h.check": "Last check",
        "ap.h.noCheck": "No check recorded for this build yet.",
        "ap.h.failN|zero": "None failed",
        "ap.h.failN|one": "1 failed",
        "ap.h.failN|two": "2 failed",
        "ap.h.failN|few": "{n} failed",
        "ap.h.failN|many": "{n} failed",
        "ap.h.failN|other": "{n} failed",
        "ap.h.allPass": "All passed",
        "ap.h.passOf": "{pass} of {tests} tests passed",
        "ap.h.checkAt": "Date and time",
        "ap.h.build": "Build ID",
        "ap.h.result": "Result",
        "ap.h.report": "Open the test report",
        "ap.h.noReport": "The test report is not available for this build.",
        "ap.h.runs": "Recent engine runs",
        "ap.h.runsSub": "Each run with its real time, its reason and its measured duration, from the audit log.",
        "ap.h.runAt": "Time",
        "ap.h.runWhy": "Reason",
        "ap.h.noRuns": "No runs recorded yet.",
        "ap.why.start": "Start-up",
        "ap.why.prealert": "EMS call",
        "ap.why.prealert_cancel": "Call cancelled",
        "ap.why.prealert_update": "Call updated",
        "ap.why.orlist": "OR list",
        "ap.why.census": "Census update",
        "ap.why.settings": "Settings changed",
        "ap.why.reconcile": "Arrivals recorded",
        "ap.why.or_reconcile": "OR cancellations recorded",
        "ap.why.or_correct": "OR cancellations corrected",
        "ap.why.transfer": "Patient transfer",
        "ap.why.approve": "Nurse approved",
        "ap.why.confirm": "Nurse assignment confirmed",
        "ap.why.reconnect": "Hakeem feed restored",
        "ap.why.reset": "Reset",
        "ap.as.note": "The numbers Tebyan builds its forecast on, with plain names and where each comes from. These are the demo defaults; a hospital admin's changes hold for that session only.",
        "ap.as.title": "Parameters and their sources",
        "ap.as.filter": "Source type",
        "ap.as.type": "Source type",
        "ap.as.type.all": "All",
        "ap.as.type.sci": "Scientific",
        "ap.as.type.team": "Team assumption",
        "ap.as.type.hosp": "Hospital setting",
        "ap.as.def.sci": "From a published source: a study or a standard.",
        "ap.as.def.team": "The Tebyan team's assumption for the demo; in a pilot it is measured from hospital records.",
        "ap.as.def.hosp": "Set by the hospital: its admin, on Units & rosters and Planning & alerts.",
        "ap.as.notYet": "The parameters have not arrived from the server yet.",
        "ap.prm.capacity": "ICU beds",
        "ap.prm.ratio": "Patients per nurse",
        "ap.prm.rosterDay": "Nurses on the morning roster (07:00)",
        "ap.prm.rosterEve": "Nurses on the evening roster (15:00)",
        "ap.prm.rosterNight": "Nurses on the night roster (23:00)",
        "ap.prm.census": "ICU patients at the start of the scenario",
        "ap.prm.admitsPerDay": "Routine ICU admissions per day",
        "ap.prm.meanLosDays": "Average ICU stay (days)",
        "ap.prm.priorA": "Starting estimate of arrivals: arrived",
        "ap.prm.priorB": "Starting estimate of arrivals: did not arrive",
        "ap.prm.qRed": "Chance a red casualty needs the ICU",
        "ap.prm.qYellow": "Chance a yellow casualty needs the ICU",
        "ap.prm.qGreen": "Chance a green casualty needs the ICU",
        "ap.prm.edDelayMinH": "Shortest time from the ED to the ICU (hours)",
        "ap.prm.edDelayMaxH": "Longest time from the ED to the ICU (hours)",
        "ap.prm.level": "Planning level",
        "ap.prm.futures": "Futures computed at each update",
        "ap.prm.seed": "Random seed",
        "ap.prm.orCancelA": "Starting estimate of cancellations: cancelled",
        "ap.prm.orCancelB": "Starting estimate of cancellations: not cancelled",
        "ap.prm.qCardiac": "Chance a heart operation leads to the ICU",
        "ap.prm.qNeuro": "Chance a brain operation leads to the ICU",
        "ap.prm.networkFutures": "Futures per hospital in the network",
        "ap.psrc.capacity": "A simulated 20-bed ICU, as in the presentation.",
        "ap.psrc.ratio": "Jordanian Nursing Council, 2008: two patients per ICU nurse.",
        "ap.psrc.rosterDay": "An example roster (9 / 8 / 8). In a pilot it comes from the unit's roster.",
        "ap.psrc.rosterEve": "An example roster. In a pilot it comes from the unit's roster.",
        "ap.psrc.rosterNight": "An example roster. In a pilot it comes from the unit's roster.",
        "ap.psrc.census": "The demo scenario's assumption. In a pilot it comes from the Hakeem feed.",
        "ap.psrc.admitsPerDay": "The team's assumption for the demo. In a pilot it is measured from hospital records.",
        "ap.psrc.meanLosDays": "The team's assumption for the demo. In a pilot it is measured from hospital records.",
        "ap.psrc.priorA": "The team's assumption: Beta(8, 2), so 80% of those reported arrive before any learning.",
        "ap.psrc.priorB": "The team's assumption, together with the one above.",
        "ap.psrc.qRed": "The team's assumption. In a pilot it is measured from hospital records.",
        "ap.psrc.qYellow": "The team's assumption. In a pilot it is measured from hospital records.",
        "ap.psrc.qGreen": "The team's assumption. In a pilot it is measured from hospital records.",
        "ap.psrc.edDelayMinH": "The team's assumption. In a pilot it is measured from hospital records.",
        "ap.psrc.edDelayMaxH": "The team's assumption. In a pilot it is measured from hospital records.",
        "ap.psrc.level": "P80 by default; the hospital chooses its level.",
        "ap.psrc.futures": "2,000 futures at each update, as in the presentation.",
        "ap.psrc.seed": "A fixed number, so the same inputs give the same result.",
        "ap.psrc.orCancelA": "Jordan University Hospital, 2012\u20132016: 9.3% of scheduled operations were cancelled (PMID 28835881). The strength of the estimate (10) is the team's assumption.",
        "ap.psrc.orCancelB": "Beta(0.93, 9.07): a mean of 9.3%, from the same source.",
        "ap.psrc.qCardiac": "The team's assumption: most scheduled heart operations go to the ICU afterwards. In a pilot it is measured from hospital records.",
        "ap.psrc.qNeuro": "The team's assumption: many scheduled brain operations, not all, go to the ICU afterwards. In a pilot it is measured from hospital records.",
        "ap.psrc.networkFutures": "600 per hospital so that each update stays quick; this ICU stays at 2,000.",
        "ap.au.system": "System",
        "ap.au.platform": "Platform",
        "ap.au.title": "What happened, newest first",
        "ap.au.sub": "Every action with the role that took it, the hospital and the real time. Technical detail on expand.",
        "ap.au.subOne": "{hospital}'s actions only, with the role that took them and the real time. Technical detail on expand.",
        "ap.au.filter": "Event type",
        "ap.au.who": "Who (role)",
        "ap.au.hospital": "Hospital",
        "ap.au.what": "What happened",
        "ap.au.more": "Detail",
        "ap.au.none": "No actions yet.",
        "ap.au.detail": "Technical detail",
        "ap.au.less": "Hide the detail",
        "ap.ev.prealert": "EMS call",
        "ap.ev.prealert_cancel": "Call cancelled",
        "ap.ev.prealert_update": "Call updated",
        "ap.ev.reconcile": "Arrivals recorded",
        "ap.ev.or_reconcile": "OR cancellations",
        "ap.ev.or_correct": "OR correction",
        "ap.ev.request": "Nurse request",
        "ap.ev.decision": "Decision",
        "ap.ev.request_assign": "Nurse assigned",
        "ap.ev.request_confirm": "Assignment confirmed",
        "ap.ev.request_start": "Shift started",
        "ap.ev.request_cancel": "Request cancelled",
        "ap.ev.alert": "Alert",
        "ap.ev.alert_close": "Alert closed",
        "ap.ev.alert_ack": "Alert acknowledged",
        "ap.ev.whatif": "What-if",
        "ap.ev.settings": "Settings",
        "ap.ev.transfer": "Transfer",
        "ap.ev.transfer_stage": "Transfer stage",
        "ap.ev.orlist": "OR list",
        "ap.ev.census": "Census update",
        "ap.ev.hl7": "HL7 message",
        "ap.ev.forecast": "Recompute",
        "ap.ev.feed": "Hakeem feed",
        "ap.ev.reset": "Reset",
        "ap.ev.user_role": "Role change",
        "ap.ev.user_active": "Activation",
        "ap.ev.server_start": "Server start",
        "ap.ev.server_stop": "Server stop",
        "ap.ev.error": "Error",
        "ap.hk.orSent": "OR list {id} sent \xB7 Tebyan accepted {aa} of {n} messages",
        "ap.hk.csSent": "Census update {id} sent \xB7 Tebyan accepted {aa} of {n} messages",
        "ap.hk.superOnly": "Only the platform super admin can do this.",
        "ap.hk.cut": "The Hakeem feed is cut: restore it from the demo bar first.",
        "ap.hk.feed": "The Hakeem feed",
        "ap.hk.lastMsg": "Last message received",
        "ap.hk.noMsg": "No message yet",
        "ap.hk.link": "Link",
        "ap.hk.linkV": "HL7 v2 over MLLP \xB7 simulated on this machine",
        "ap.hk.sim": "Sending from Hakeem (simulation)",
        "ap.hk.simTag": "Simulation: these buttons stand in for the Hakeem system; what they send is not real hospital data.",
        "ap.hk.or": "The scheduled OR list",
        "ap.hk.orSub": "Today's preset list in the scenario: types, times and counts only.",
        "ap.hk.opType": "Operation",
        "ap.hk.opStart": "Start",
        "ap.hk.opMin": "Length (min)",
        "ap.hk.noOps": "No operations in the list.",
        "ap.hk.orGo": "Send the OR list",
        "ap.hk.orNote": "Once it is sent, the ICU records the cancellations on its Incoming signals page.",
        "ap.hk.cs": "Census update",
        "ap.hk.csSub": "ICU admissions and discharges, as Hakeem sends them.",
        "ap.hk.admit": "Admitted",
        "ap.hk.discharge": "Discharged",
        "ap.hk.less.admit": "One admission fewer",
        "ap.hk.more.admit": "One admission more",
        "ap.hk.less.discharge": "One discharge fewer",
        "ap.hk.more.discharge": "One discharge more",
        "ap.hk.csGo": "Send the update ({a} in \xB7 {d} out)",
        "ap.hk.csZero": "Choose at least one admission or discharge.",
        "ap.hk.sent": "Sent in this session",
        "ap.hk.orOpen": "Waiting for the ICU to record",
        "ap.hk.kind": "Event class",
        "ap.hk.kind.orlist": "OR list",
        "ap.hk.kind.census": "Census update",
        "ap.hk.kind.prealert": "EMS pre-alert",
        "ap.hk.kind.cancel": "Pre-alert cancellation",
        "ap.hk.kind.prealert_cancel": "Pre-alert cancellation",
        "ap.hk.orLine": "{n} operations",
        "ap.hk.csLine": "{a} in \xB7 {d} out",
        "ap.hk.batch": "ID",
        "ap.hk.content": "Content",
        "ap.hk.acks": "Accepted",
        "ap.hk.icu": "At the ICU",
        "ap.hk.noneSent": "Nothing sent yet in this session.",
        "ap.hk.msgsSub": "The message type is the HL7 format itself; the event class is what it means to Tebyan.",
        "ap.hk.msgType": "Message type",
        "ap.hk.event": "Event class",
        "ap.hk.aa": "AA \xB7 accepted",
        "ap.hk.ar": "AR \xB7 refused",
        "ap.hk.dup": "duplicate",
        "ap.hk.noMsgs": "No messages yet.",
        "ap.ho.fresh": "Fresh",
        "ap.ho.stale": "Stale",
        "ap.ho.noData": "No messages yet",
        "ap.ho.assumed": "Assumed numbers",
        "ap.ho.notYet": "The hospital list has not arrived from the server yet.",
        "ap.ho.title": "Hospitals using Tebyan",
        "ap.ho.sub": "Hospital A is the demo hospital on the simulated Hakeem feed; the others are fictional and every number of theirs is an assumption.",
        "ap.ho.name": "Hospital",
        "ap.ho.units": "Units",
        "ap.ho.data": "Data freshness",
        "ap.ho.int": "Integration",
        "ap.ho.self": "this hospital",
        "ap.ho.open": "Details",
        "ap.ho.openOf": "Details of {name}",
        "ap.ho.back": "All hospitals",
        "ap.ho.unit": "Unit",
        "ap.ho.cap": "Beds",
        "ap.ho.ratio": "Beds per nurse",
        "ap.ho.roster": "Roster 07 / 15 / 23",
        "ap.ho.censusNow": "Patients now",
        "ap.ho.noUnits": "No units.",
        "ap.ho.state": "Status",
        "ap.ho.lastData": "Last data received",
        "ap.ho.kind": "Where the numbers come from",
        "ap.ho.kind.live": "The Hakeem feed (simulated)",
        "ap.ho.kind.assumption": "Assumed for the demo",
        "ap.ho.note": "Description",
        "ap.ho.selfNote": "The demo hospital: its forecast and census come from the simulated Hakeem feed.",
        "ap.ho.demoNote": "A fictional hospital for the demo: no real integration, and every number is an assumption.",
        "ap.ho.int.connected": "Connected",
        "ap.ho.int.cut": "Cut",
        "ap.ho.int.demo": "Demo only",
        "ap.br.pts": "{d} pts",
        "ap.br.title": "Shift briefing \xB7 {hospital} \xB7 {unit}",
        "ap.br.hours": "{start} to {end}",
        "ap.br.planned": "planned {n}",
        "ap.br.ifConfirmed": "{pct} if the assignment is confirmed",
        "ap.br.numbers": "Tonight's numbers",
        "ap.br.need": "Needed at {level}",
        "ap.br.roster": "Rostered (confirmed)",
        "ap.br.gap": "Gap",
        "ap.br.gapN": "{n} short",
        "ap.br.noGap": "No gap",
        "ap.br.risk": "Shortfall odds",
        "ap.br.apart": "The gap: the need at the planning level minus the roster. The shortfall odds: the share of possible nights on which the roster is not enough.",
        "ap.br.level": "Planning level",
        "ap.br.sources": "What changed tonight's number",
        "ap.br.base": "Start: no signals",
        "ap.br.inter": "The signals together",
        "ap.br.nowRow": "Now",
        "ap.br.src": "Source",
        "ap.br.kind": "Kind",
        "ap.br.effect": "Shortfall odds",
        "ap.br.kind.base": "baseline",
        "ap.br.kind.call": "EMS call",
        "ap.br.kind.orlist": "OR list",
        "ap.br.kind.census": "Census update",
        "ap.br.kind.transfers": "Transfer",
        "ap.br.kind.nurse": "Extra nurse",
        "ap.br.kind.inter": "interaction",
        "ap.br.kind.now": "result",
        "ap.br.noSources": "No signal or decision has changed the number yet.",
        "ap.br.times": "Data times",
        "ap.br.scenario": "Scenario time",
        "ap.br.engineAt": "Last engine run (real time)",
        "ap.br.dataAt": "Last data received (real time)",
        "ap.br.noData": "No data received yet",
        "ap.br.open": "Tonight's requests and alerts",
        "ap.br.req": "Extra nurse request ({n})",
        "ap.br.alert": "Alert: shortfall odds {pct}",
        "ap.br.id": "ID",
        "ap.br.item": "Item",
        "ap.br.status": "Status",
        "ap.br.noOpen": "No requests or alerts for tonight.",
        "ap.br.handover": "Handover:",
        "ap.br.handReq": "Request {id}: {status}.",
        "ap.br.handRisk": "Shortfall odds now {pct}.",
        "ap.br.generated": "From the engine run of {t} \xB7 simulation: fictional data and patients",
        "ap.br.st.pending": "waiting for nursing management",
        "ap.br.st.approved": "approved \xB7 planned",
        "ap.br.st.assigned": "nurse assigned \xB7 waiting for confirmation",
        "ap.br.st.confirmed": "assignment confirmed",
        "ap.br.st.on_shift": "on shift",
        "ap.br.st.declined": "declined",
        "ap.br.st.cancelled": "cancelled",
        "ap.br.al.new": "new",
        "ap.br.al.ongoing": "ongoing",
        "ap.br.al.rising": "rising",
        "ap.br.al.falling": "falling",
        "ap.br.al.closed": "closed",
        "ap.lg.all": "all",
        "ap.lg.curve": "Curve",
        "ap.lg.shape": "Shape",
        "ap.lg.mean": "Mean",
        "ap.lg.accuracy": "This ledger learns from the signals only: how many of those reported actually arrive, and how many booked operations are cancelled. Forecast-versus-actual accuracy needs real hospital data and is not shown here.",
        "ap.lg.asOf": "Up to date as of the engine run of {t}",
        "ap.lg.axAmb": "Axis: the share of reported casualties who actually arrive",
        "ap.lg.axOr": "Axis: the share of booked operations that are cancelled",
        "tn.al.open": "Open alerts: {n}",
        "tn.h72.sub": "The likely range of each shift, the {level} line we plan on, and {n} of the computed futures.",
        "em.or.notYet": "Not recorded yet",
        "em.or.booked|one": "1 operation booked",
        "em.or.booked|two": "two operations booked",
        "em.or.booked|few": "{n} operations booked",
        "em.or.booked|many": "{n} operations booked",
        "em.or.booked|other": "{n} operations booked",
        "em.in.max": "Not more than {total}.",
        "tr.cancelled": "Cancelled",
        "ap.h.data.cutNone": "The Hakeem feed is cut, and no messages arrived in this session.",
        "ap.h.data.noneShort": "No messages yet",
        "ap.ho.waiting": "Waiting for the first message",
        "nb.shift.day": "{weekday} {date}",
        "nb.shift.tonightDay": "Tonight \xB7 {weekday} {date}",
        "ap.ho.rDay": "Day nurses",
        "ap.ho.rEve": "Evening nurses",
        "ap.ho.rNight": "Night nurses",
        "ap.pctUnder1": "less than {pct}",
        "sh.feed.ok": "HL7 \xB7 simulation",
        "sh.feed.cut": "HL7 \xB7 cut",
        "sh.foot.pill": "Simulation \xB7 fictional hospitals and data",
        "sh.brand.other": "\u062A\u0628\u064A\u0627\u0646",
        "sh.search": "Search Tebyan",
        "sh.search.none": "No page by that name in your menu",
        "sh.demo.resetShort": "Reset",
        "sh.demo.feedCutShort": "Cut feed",
        "sh.demo.feedRestoreShort": "Restore feed",
        "sh.demo.storyShort": "Story",
        "sh.badge": "{n} waiting for action",
        "nb.risk.purpose": "The odds of a shortfall on every coming shift \xB7 planning level P80 \xB7 alert threshold {warn}",
        "nb.rc.title": "Shortfall risk over the next nine shifts",
        "nb.rc.after": "After signal {ids}",
        "nb.rc.afterMany": "After signals {ids}",
        "nb.rc.afterDec": "Now: after {ids} and the decisions",
        "nb.rc.now": "Now",
        "nb.rc.before": "Before",
        "nb.rc.thr": "Alert threshold {p}",
        "nb.rc.levels": "Bar colour is the level: stable, warning, critical",
        "nb.rc.aria": "Shortfall risk per shift: {list}",
        "nb.rc.table": "The numbers as a table",
        "nb.rc.h.shift": "Shift",
        "nb.mx.title": "Roster against need (P80)",
        "nb.mx.sub": "Need at the planning level P80: enough on 8 nights in 10. Balance: rostered minus needed.",
        "nb.mx.roster": "Rostered",
        "nb.mx.need": "Needed",
        "nb.mx.bal": "Balance",
        "nb.mx.planned": "planned {n}",
        "nb.mx.tonight": "Tonight",
        "nb.wi.title": "What if",
        "nb.wi.only": "A trial only. The plan does not change",
        "nb.wi.absent": "A nurse absent tonight",
        "nb.wi.extra": "An extra nurse",
        "nb.wi.more": "Try others in What if",
        "nb.wi.aria": "{what}: tonight's risk {p}",
        "nb.al.titleN": "Alerts ({n})",
        "nb.al.line": "Shortfall risk",
        "nb.al.over": "Over the threshold {p}",
        "nb.al.at": "at trigger {p}",
        "nb.al.closedN": "Closed ({n})",
        "nb.al.owner": "Owner: {who}",
        "nb.req.titleN": "Nurse requests ({n})",
        "nb.req.what": "{n} extra for the {shift} shift",
        "nb.req.note": "Approval is a decision, not an assignment: the nurse's arrival is recorded after confirmation",
        "nb.shift.wt": "{weekday} {time}",
        "nb.net.h1": "Network: staffed beds expected free",
        "nb.net.purpose": "{n} fictional hospitals \xB7 now to 72 hours \xB7 planning level P80",
        "nb.net.mx.travel": "Travel time",
        "nb.net.mx.cap": "Capacity / occupied now",
        "nb.net.col.now": "Now",
        "nb.net.col.h24": "+24 h",
        "nb.net.col.h48": "+48 h",
        "nb.net.col.h72": "+72 h",
        "nb.net.min": "{m} min",
        "nb.net.self": "(this unit)",
        "nb.net.nobed": "no bed {p}",
        "nb.net.lt1": "under {p}",
        "nb.net.band.room": "Room",
        "nb.net.band.tight": "At the limit",
        "nb.net.band.short": "Short",
        "nb.net.key": "Big number: free staffed beds at P80 (negative is a shortfall). \xABNo bed\xBB: the odds that no staffed bed is free.",
        "nb.net.how": "How to read the numbers",
        "nb.net.cellAria": "{h}: {n} at P80, no bed {p}",
        "nb.net.more": "The range per hospital (P10 to P80)",
        "nb.np.title": "Transfer proposal \xB7 {id}",
        "nb.np.move": "Move {n} from {from} to {to}",
        "nb.np.when": "{min} min \xB7 {within}",
        "nb.np.within.now": "now",
        "nb.np.within.h24": "within 24 hours",
        "nb.np.within.h48": "within 48 hours",
        "nb.np.within.h72": "within 72 hours",
        "nb.np.why": "Reason",
        "nb.np.note": "No transfer without a yes \xB7 a proposal is not a booking",
        "nb.np.none": "No transfer proposal now.",
        "nb.np.noneWhy": "Tebyan proposes a transfer when no staffed bed is left here and there is room nearby.",
        "nb.np.last": "Last transfer: {id} \xB7 {stage}",
        "nb.np.follow": "Follow it in Transfers",
        "nb.np.empty": "No proposal",
        "sh.compute": "{n} futures in {ms}",
        "tn.lt1": "under 1%",
        "tn.was.sig": "was {before} before ambulance call {id}",
        "tn.was": "was {before} before {change}",
        "tn.bed.short": "no nurse",
        "tn.bed.planned": "nurse planned",
        "tn.bed.aria2": "Bed {n}: {occ}, odds it is needed tonight {pct}, {cover}",
        "tn.key.occ": "Occupied now ({n})",
        "tn.key.nurse": "Has a nurse tonight ({n})",
        "tn.key.hatched": "No nurse tonight ({n})",
        "tn.key.pct": "Odds the bed is needed",
        "tn.key.station": "Nurse station",
        "tn.key.sim": "Simulation \xB7 fictional data",
        "tn.floor.title": "Tonight's bed layout",
        "tn.floor.sub": "{hospital} \xB7 {unit} (simulation)",
        "tn.tbl.caption2": "The unit's beds tonight: occupied now, the odds each is needed, and coverage",
        "tn.tbl.now": "Now",
        "tn.al.title": "Alerts ({n})",
        "tn.al.none": "No open alerts",
        "tn.al.pill.warning": "Warning",
        "tn.al.none24": "No alerts in the next 24 hours",
        "tn.al.later": "After 24 hours: {n} more within the 72 hours",
        "tn.heat.lg.short": "Short (\u22121 or less)",
        "tn.l72.tip1": "Median {p50} \xB7 range {range}",
        "tn.l72.tip2": "With a nurse {staffed} \xB7 shortage risk {risk}",
        "tn.l72.cap": "Capacity {beds}",
        "tn.l72.now": "Now: {beds}",
        "tn.l72.lg.cap": "Capacity",
        "tn.l72.lg.staff": "Beds with a nurse",
        "tn.l72.lg.p50": "Median",
        "tn.l72.lg.band": "80% range (P10\u2013P90)",
        "tn.al.pill.critical": "Critical",
        "tn.al.row": "Shortage risk {pct} \xB7 {shift}",
        "tn.al.rowline": "Crossed the {th} threshold \xB7 {status}",
        "tn.why.title": "Why did the number change?",
        "tn.why.sig": "Ambulance call {id} ({cause}, {injured}, arriving in {min})",
        "tn.why.upc": "{cause} raised tonight's shortage risk from {before} to {now}.",
        "tn.why.downc": "{cause} lowered tonight's shortage risk from {before} to {now}.",
        "tn.why.move": "Tonight's shortage risk went from {before} to {now} ({change}).",
        "tn.why.flat": "Tonight's shortage risk is {now}; the last update did not change it.",
        "tn.why.plus1": "One more nurse brings it down to {after}.",
        "tn.why.planned": "Once the extra nurse is confirmed it falls to {after}.",
        "tn.why.confirmed": "The extra nurse is confirmed; the risk is now {now}.",
        "tn.sk.title": "Where tonight's expected demand comes from",
        "tn.sk.wait": "Sources: \u2014",
        "tn.sk.total": "Expected demand",
        "tn.sk.unit": "beds",
        "tn.sk.current": "Patients there now",
        "tn.sk.routine": "Routine admissions",
        "tn.sk.signal": "Ambulance call {id} \xB7 {cause}",
        "tn.sk.foot": "Against {beds} with a nurse \xB7 the model's mean",
        "tn.heat.title": "Balance of the coming shifts",
        "tn.heat.open": "Open this shift in the 72 hours",
        "tn.heat.beds": "Beds",
        "tn.heat.beds.sub": "(surplus or shortfall \xB7 {level})",
        "tn.heat.nurses": "Nurses",
        "tn.heat.risk": "Shortage risk",
        "tn.heat.lg.plus": "Surplus (+1 or more)",
        "tn.heat.lg.zero": "At the limit (0)",
        "tn.heat.lg.minus1": "Short (\u22121)",
        "tn.heat.lg.minus2": "Short (\u22122 or more)",
        "tn.heat.lg.risk": "Shortage risk: warning from {warn}, critical from {urgent}",
        "tn.tabs": "Tonight's view",
        "tn.view.dash": "Tonight's board",
        "tn.view.floor": "Bed layout",
        "tn.title": "Tonight: is tonight's roster enough?",
        "tn.sub": "{shift} \xB7 {weekday} {date} \xB7 {hours} \xB7 {unit}",
        "tn.shiftn.night": "Night shift",
        "tn.shiftn.day": "Day shift",
        "tn.shiftn.eve": "Evening shift",
        "tn.kpi.occ": "Bed occupancy",
        "tn.kpi.occ.sub": "{n} of {cap}",
        "tn.kpi.free": "Staffed beds free now",
        "tn.kpi.nurses": "Tonight's nurse balance",
        "tn.kpi.nurses.sub": "{roster} scheduled \xB7 {need} needed",
        "tn.kpi.risk": "Tonight's shortage risk",
        "tn.hist.title": "{n} possible nights: how many beds tonight?",
        "tn.hist.staff": "{beds} with a nurse",
        "tn.hist.foot": "{n} of {total} exceed {beds} = {pct}",
        "tn.hist.aria": "Beds needed tonight across {n} possible nights",
        "tn.fan.title": "Beds needed \xB7 the next 72 hours",
        "tn.panel.head2": "{shift} \xB7 {unit}",
        "tn.panel.date": "{weekday} {date} \xB7 {hours}",
        "tn.act.note": "The request goes to nursing management for approval",
        "tn.sk.or": "Hakeem OR list",
        "em.c1": "At Civil Defence",
        "em.c2": "Going out: counts only",
        "em.c2.sub": "The message to the hospital carries no names, no text and no audio.",
        "em.c3": "Arrives at Tebyan",
        "em.c3.sub|one": "One HL7 message to {hospital}, carrying only the triage colour.",
        "em.c3.sub|two": "Two HL7 messages to {hospital}, one per injured person, carrying only the triage colour.",
        "em.c3.sub|few": "{n} HL7 messages to {hospital}, one per injured person, carrying only the triage colour.",
        "em.c3.sub|many": "{n} HL7 messages to {hospital}, one per injured person, carrying only the triage colour.",
        "em.c3.sub|other": "{n} HL7 messages to {hospital}, one per injured person, carrying only the triage colour.",
        "em.c3.sub0": "One HL7 message per injured person to {hospital}, carrying only the triage colour.",
        "em.legend": "Cause \xB7 count \xB7 triage \xB7 arrival time",
        "em.cc.total0": "\u2014 injured",
        "em.check": "Check the counts before sending",
        "em.why.check": "Tick \u201CCheck the counts before sending\u201D first.",
        "em.unsure.line": "Check this: {fields}. A word in the call was unclear; check it, then tick the box.",
        "em.hl7.none": "The messages appear here once the counts are read.",
        "em.code.wait": "not sent",
        "em.arrived": "The counts arrived: {aa} accepted (AA).",
        "em.arrived.ar": "The counts arrived: {aa} accepted (AA), {ar} refused (AR).",
        "em.lib": "Call library",
        "em.lib.n|one": "One call in two languages",
        "em.lib.n|two": "Two calls in two languages",
        "em.lib.n|few": "{n} calls in two languages",
        "em.lib.n|many": "{n} calls in two languages",
        "em.lib.n|other": "{n} calls in two languages",
        "nb.al.moreN": "More alerts ({n})",
        "nb.np.approvedT": "Approved \xB7 {id}: {from} to {to}",
        "nb.np.declinedT": "Declined \xB7 {id}: {from} to {to}",
        "nb.np.cancelledT": "Cancelled \xB7 {id}: {from} to {to}",
        "nb.np.stageNow": "Stage now"
      };
    }
  });

  // console/i18n.js
  var require_i18n = __commonJS({
    "console/i18n.js"(exports, module) {
      "use strict";
      init_globals();
      (function(root) {
        var rulesCache = {};
        function rules(lang) {
          if (!rulesCache[lang]) rulesCache[lang] = typeof Intl === "object" && Intl.PluralRules ? new Intl.PluralRules(lang) : null;
          return rulesCache[lang];
        }
        function has(dict, key) {
          return Object.prototype.hasOwnProperty.call(dict, key);
        }
        function fill(s, vars) {
          return String(s).replace(/\{\*?([\w.:-]+)\}/g, function(m, k) {
            return vars && vars[k] !== void 0 && vars[k] !== null ? String(vars[k]) : m;
          });
        }
        function pick(dict, key, count) {
          var k = key;
          if (typeof count === "number") {
            var lang = dict["app.lang"] || "ar", r = rules(lang);
            var cat = count === 0 && has(dict, key + "|zero") ? "zero" : r ? r.select(count) : count === 1 ? "one" : "other";
            k = has(dict, key + "|" + cat) ? key + "|" + cat : has(dict, key + "|other") ? key + "|other" : key;
          }
          return has(dict, k) ? dict[k] : key;
        }
        function t(dict, key, vars, count) {
          return fill(pick(dict, key, count), vars);
        }
        function num(n) {
          return typeof n === "number" ? n.toLocaleString("en-US", { maximumFractionDigits: 1 }) : String(n);
        }
        var api = { t, pick, fill, num };
        if (typeof module === "object" && module.exports) module.exports = api;
        else root.TebyanI18n = api;
      })(exports);
    }
  });

  // src/server/session.js
  var require_session = __commonJS({
    "src/server/session.js"(exports, module) {
      "use strict";
      init_globals();
      var crypto = require_crypto();
      var rbac = require_rbac();
      var network = require_network();
      var i18n = { ar: require_ar(), en: require_en() };
      var { t } = require_i18n();
      var COOKIE = "tebyan_sid";
      var IDLE_MS = 2 * 60 * 60 * 1e3;
      var MAX_SESSIONS = 500;
      var LANGS = ["ar", "en"];
      var RANK = { "-": 0, V: 1, A: 2 };
      var SELF = network.hospitals.find((h) => h.self) || network.hospitals[0];
      var HOSPITAL = Object.freeze({ id: SELF.id, name_ar: SELF.name_ar, name_en: SELF.name_en || "Hospital " + SELF.id });
      var HOSPITAL_ROLES = ["icu", "nursing", "beds", "admin"];
      var ACCOUNT_ROLES = HOSPITAL_ROLES;
      function hospital() {
        return { id: HOSPITAL.id, name_ar: HOSPITAL.name_ar, name_en: HOSPITAL.name_en };
      }
      function workspace(role) {
        return role && rbac.workspaces[role] ? rbac.workspaces[role].slice() : [];
      }
      function deny(status, reason_ar, reason_en) {
        const e = new Error(reason_en);
        e.status = status;
        e.reason_ar = reason_ar;
        e.reason_en = reason_en;
        return e;
      }
      function createSessions({ cloud = false } = {}) {
        const map = /* @__PURE__ */ new Map();
        function sidOf(req) {
          const m = new RegExp("(?:^|;\\s*)" + COOKIE + "=([0-9a-f]{32})(?:;|$)").exec(req.headers && req.headers.cookie || "");
          return m ? m[1] : null;
        }
        function cookie2(sid) {
          return COOKIE + "=" + sid + "; Path=/; Max-Age=" + IDLE_MS / 1e3 + "; HttpOnly; SameSite=Lax" + (cloud ? "; Secure" : "");
        }
        function get(req, res) {
          const now = Date.now();
          let sid = sidOf(req);
          let s = sid ? map.get(sid) : null;
          if (s && now - s.seen > IDLE_MS) {
            map.delete(sid);
            s = null;
          }
          if (!s) {
            if (!sid) {
              sid = crypto.randomBytes(16).toString("hex");
              if (res && !res.headersSent) res.setHeader("Set-Cookie", cookie2(sid));
            }
            s = { sid, role: null, lang: "ar", seen: now, users: null };
            map.set(sid, s);
            if (map.size > MAX_SESSIONS) map.delete(map.keys().next().value);
          } else if (res && !res.headersSent && !cloud) res.setHeader("Set-Cookie", cookie2(sid));
          s.seen = now;
          return s;
        }
        function access(role, page) {
          return role && rbac.pages[page] ? rbac.pages[page][role] || "-" : "-";
        }
        function acts(role) {
          return Object.keys(rbac.acts).filter((a) => rbac.acts[a].includes(role));
        }
        function view(s, extra) {
          const role = s.role;
          const sections = role ? rbac.sections.map((x) => ({ id: x.id, pages: x.pages.filter((p) => access(role, p) !== "-") })).filter((x) => x.pages.length) : [];
          const pages = {};
          if (role) {
            workspace(role).forEach((p) => {
              pages[p] = access(role, p);
            });
            Object.keys(rbac.pages).forEach((p) => {
              if (!(p in pages) && access(role, p) !== "-") pages[p] = access(role, p);
            });
          }
          return Object.assign({
            signed_in: !!role,
            role,
            lang: s.lang,
            home: role ? rbac.homes[role] : null,
            menu: workspace(role),
            hospital: hospital(),
            account: role ? { role, hospital: HOSPITAL_ROLES.includes(role) ? hospital() : null } : null,
            sections,
            pages,
            acts: role ? acts(role) : [],
            // the roles page cards list each role's real menu (fix plan §2.1: the cards and the matrix say the same thing)
            roles: rbac.roles.map((r) => ({ id: r, home: rbac.homes[r], menu: workspace(r) })),
            // the Users & roles page renders the matrix itself (§3.4); only the roles that may open that page get it
            matrix: role && access(role, "users") !== "-" ? rbac.pages : null
          }, extra || {});
        }
        function reason(s, key, vars) {
          const pick = (lang) => t(i18n[lang], key, vars ? vars(lang) : {});
          return { reason: pick(s.lang), reason_ar: pick("ar"), reason_en: pick("en") };
        }
        function can(s, method, path) {
          const key = method + " " + path;
          const rule = rbac.endpoints[key];
          if (!rule) return { ok: true };
          if (!s.role) return Object.assign({ ok: false }, reason(s, "rbac.signin"));
          const have = access(s.role, rule.page);
          const okRank = RANK[have] >= RANK[rule.need];
          const okAct = !rule.act || rbac.acts[rule.act].includes(s.role);
          if (okRank && okAct) return { ok: true };
          const actKey = "act." + (rule.act || rule.page);
          return Object.assign({ ok: false }, reason(s, "rbac.denied", (lang) => ({
            role: t(i18n[lang], "role." + s.role + ".name"),
            act: t(i18n[lang], actKey),
            page: t(i18n[lang], "page." + rule.page + ".name")
          })));
        }
        function guarded(method, path) {
          return Object.prototype.hasOwnProperty.call(rbac.endpoints, method + " " + path);
        }
        function signin(s, role) {
          if (!rbac.roles.includes(role)) return false;
          s.role = role;
          return true;
        }
        function signout(s) {
          s.role = null;
        }
        function setLang(s, lang) {
          if (!LANGS.includes(lang)) return false;
          s.lang = lang;
          return true;
        }
        function accounts(s) {
          if (!s.users) s.users = rbac.accounts.map((a) => ({ id: a.id, role: a.role, hospital: a.hospital, status: a.status, changed: false }));
          return s.users;
        }
        function users(s) {
          return accounts(s).filter((a) => a.hospital === HOSPITAL.id).map((a) => Object.assign({}, a));
        }
        function findUser(s, id) {
          const u = typeof id === "string" ? accounts(s).find((a) => a.id === id && a.hospital === HOSPITAL.id) : null;
          if (!u) throw deny(404, "\u0644\u0627 \u064A\u0648\u062C\u062F \u062D\u0633\u0627\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", "There is no account with this ID.");
          return u;
        }
        function lastAdmin(s, u) {
          return u.role === "admin" && u.status === "active" && accounts(s).filter((a) => a.role === "admin" && a.status === "active").length === 1;
        }
        function setUserRole(s, id, role) {
          const u = findUser(s, id);
          if (!ACCOUNT_ROLES.includes(role)) throw deny(400, "\u0644\u0627 \u064A\u0645\u0643\u0646 \u0645\u0646\u062D \u0647\u0630\u0627 \u0627\u0644\u062F\u0648\u0631 \u0645\u0646 \u0647\u0646\u0627.", "This role cannot be given here.");
          if (u.role === role) return { user: Object.assign({}, u), from: role };
          if (lastAdmin(s, u)) throw deny(409, "\u064A\u0628\u0642\u0649 \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0623\u062F\u0645\u0646 \u0646\u0634\u0637 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.", "The hospital keeps at least one active admin.");
          const from = u.role;
          u.role = role;
          u.changed = true;
          return { user: Object.assign({}, u), from };
        }
        function setUserActive(s, id, active) {
          const u = findUser(s, id);
          if (typeof active !== "boolean") throw deny(400, "\u0642\u064A\u0645\u0629 \u0627\u0644\u062A\u0641\u0639\u064A\u0644 \u064A\u062C\u0628 \u0623\u0646 \u062A\u0643\u0648\u0646 \u0646\u0639\u0645 \u0623\u0648 \u0644\u0627.", "active must be true or false.");
          const status = active ? "active" : "inactive";
          if (u.status === status) return { user: Object.assign({}, u) };
          if (!active && lastAdmin(s, u)) throw deny(409, "\u064A\u0628\u0642\u0649 \u0641\u064A \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0623\u062F\u0645\u0646 \u0646\u0634\u0637 \u0648\u0627\u062D\u062F \u0639\u0644\u0649 \u0627\u0644\u0623\u0642\u0644.", "The hospital keeps at least one active admin.");
          u.status = status;
          u.changed = true;
          return { user: Object.assign({}, u) };
        }
        return { get, view, can, guarded, signin, signout, setLang, access, reason, users, setUserRole, setUserActive, size: () => map.size };
      }
      module.exports = { createSessions, COOKIE, IDLE_MS, HOSPITAL, hospital, workspace };
    }
  });

  // src/server/range.js
  var require_range = __commonJS({
    "src/server/range.js"(exports, module) {
      "use strict";
      init_globals();
      function byteRange(header, size) {
        const m = /^bytes=(\d*)-(\d*)$/.exec(String(header || "").trim());
        if (!m || !m[1] && !m[2]) return null;
        const start = m[1] ? Number(m[1]) : Math.max(0, size - Number(m[2]));
        const end = m[1] && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
        return start > end || start >= size ? false : { start, end };
      }
      module.exports = { byteRange };
    }
  });

  // src/server/scope.js
  var require_scope = __commonJS({
    "src/server/scope.js"(exports, module) {
      "use strict";
      init_globals();
      var rbac = require_rbac();
      var FRAME = rbac.state.frame.slice();
      var EMS_SIGNAL = rbac.state.ems_signal_fields.slice();
      var ROLES = rbac.roles.slice();
      var has = (o, k) => !!o && Object.prototype.hasOwnProperty.call(o, k);
      function listFor(role) {
        return role && ROLES.includes(role) && Array.isArray(rbac.state[role]) ? rbac.state[role].slice() : [];
      }
      function keysFor(role) {
        return FRAME.concat(listFor(role).filter((k) => !FRAME.includes(k)));
      }
      function wants(role, key) {
        return keysFor(role).includes(key);
      }
      var DERIVED = {
        receiver: (snap) => ({ accepting: !!(snap.feed && snap.feed.connected) })
      };
      function emsSignal(s) {
        const out = {};
        for (const k of EMS_SIGNAL) if (has(s, k)) out[k] = s[k];
        return out;
      }
      function frame(snap, role) {
        const out = {};
        for (const k of FRAME) {
          if (k === "role") out.role = role || null;
          else if (has(snap, k)) out[k] = snap[k];
        }
        return out;
      }
      function scope(snap, role, extra) {
        const out = frame(snap, role);
        for (const k of listFor(role)) {
          if (FRAME.includes(k)) continue;
          if (has(extra, k)) out[k] = extra[k];
          else if (has(snap, k)) out[k] = snap[k];
          else if (DERIVED[k]) out[k] = DERIVED[k](snap);
        }
        if (role === "ems" && Array.isArray(out.signals)) out.signals = out.signals.map(emsSignal);
        return out;
      }
      function full(snap, extra) {
        const out = Object.assign({}, snap, extra || {});
        out.role = null;
        for (const k of Object.keys(DERIVED)) if (!has(out, k)) out[k] = DERIVED[k](snap);
        return out;
      }
      module.exports = { scope, frame, full, wants, keysFor, listFor, FRAME, EMS_SIGNAL };
    }
  });

  // package.json
  var require_package = __commonJS({
    "package.json"(exports, module) {
      module.exports = {
        name: "tebyan",
        version: "0.1.0",
        private: true,
        description: "Tebyan: ICU beds and nurses for the next 9 shifts (simulation, counts only)",
        license: "UNLICENSED",
        engines: { node: ">=20" },
        scripts: {
          start: "node src/server/main.js",
          test: "node --test",
          ems: "node src/sim/ems.js",
          orlist: "node src/sim/hakeem.js orlist",
          census: "node src/sim/hakeem.js census",
          preflight: "node tools/preflight.js"
        }
      };
    }
  });

  // src/server/health.js
  var require_health = __commonJS({
    "src/server/health.js"(exports, module) {
      "use strict";
      init_globals();
      var fs = require_fs();
      var path = require_path_browserify();
      var crypto = require_crypto();
      var pkg = require_package();
      var engine = require_engine();
      var network = require_network();
      var APP_VERSION = String(pkg.version);
      var modelVersion = null;
      function model() {
        if (modelVersion) return modelVersion;
        const h = crypto.createHash("sha256");
        const fns = (o, prefix) => Object.keys(o).sort().forEach((k) => {
          if (typeof o[k] === "function") h.update(prefix + k + "\n" + String(o[k]) + "\n");
        });
        fns(engine, "");
        if (engine._rng) fns(engine._rng, "_rng.");
        h.update(JSON.stringify(engine.CONFIG));
        h.update(JSON.stringify(engine.M6_CONFIG || {}));
        modelVersion = "appendix-a." + h.digest("hex").slice(0, 8);
        return modelVersion;
      }
      var int = (v) => Number.isInteger(v) && v >= 0;
      function lastCheck(consoleDir) {
        if (!consoleDir) return null;
        let b;
        try {
          b = JSON.parse(fs.readFileSync(path.join(consoleDir, "build.json"), "utf8"));
        } catch (e) {
          return null;
        }
        if (!b || typeof b.build_id !== "string" || typeof b.at !== "string" || !int(b.tests) || !int(b.pass) || !int(b.fail)) return null;
        let report = null;
        try {
          if (fs.statSync(path.join(consoleDir, "test-report.txt")).isFile()) report = "test-report.txt";
        } catch (e) {
          report = null;
        }
        return { at: b.at, build_id: b.build_id, tests: b.tests, pass: b.pass, fail: b.fail, report };
      }
      function dataAt(snap) {
        const times = snap.times || {};
        if (has(times, "data_at")) return times.data_at;
        return snap.feed && snap.feed.last_message_at || null;
      }
      function has(o, k) {
        return !!o && Object.prototype.hasOwnProperty.call(o, k);
      }
      function health(snap, opts) {
        const f = snap.forecast;
        const feed = snap.feed || {};
        const times = snap.times || {};
        const seen = opts && opts.seen || {};
        const now = f && typeof f.ms === "number" && Number.isFinite(f.ms) ? f.ms : null;
        if (now !== null) {
          seen.ms = now;
          seen.futures = int(f.futures) ? f.futures : null;
        }
        const engineOk = !!(f && Array.isArray(f.shifts) && f.shifts.length === 9 && f.futures > 0 && now !== null);
        return {
          service: { ok: true },
          data: { fresh: feed.connected === true, data_at: dataAt(snap), feed_connected: feed.connected === true },
          engine: {
            ok: engineOk,
            ms: now !== null ? now : typeof seen.ms === "number" ? seen.ms : null,
            futures: f && int(f.futures) ? f.futures : seen.futures || null,
            run_at: times.engine_run_at || f && f.computed_at || null
          },
          app_version: APP_VERSION,
          model_version: model(),
          last_check: lastCheck(opts && opts.consoleDir)
        };
      }
      var UNIT = { id: "icu", name_ar: "\u0627\u0644\u0639\u0646\u0627\u064A\u0629 \u0627\u0644\u0645\u0631\u0643\u0632\u0629", name_en: "ICU" };
      function hospitals(snap) {
        const feed = snap.feed || {};
        const settings = snap.settings || {};
        const live = snap.network && Array.isArray(snap.network.hospitals) ? snap.network.hospitals : [];
        return network.hospitals.map((h) => {
          const nh = live.find((x) => x.id === h.id);
          if (h.self) {
            const unit = snap.unit || {};
            return {
              id: h.id,
              name_ar: h.name_ar,
              name_en: h.name_en || "Hospital " + h.id,
              self: true,
              units: [Object.assign({}, UNIT, {
                capacity: has(unit, "capacity") ? unit.capacity : settings.capacity,
                ratio: has(unit, "ratio") ? unit.ratio : settings.ratio,
                roster: { day: settings.rosterDay, eve: settings.rosterEve, night: settings.rosterNight },
                census_now: snap.census ? snap.census.now : null
              })],
              data: { kind: "live", fresh: feed.connected === true, data_at: dataAt(snap) },
              integration: feed.connected === true ? { status: "connected", status_ar: "\u0645\u062A\u0635\u0644 \xB7 HL7 \u0639\u0628\u0631 MLLP (\u0645\u062D\u0627\u0643\u0627\u0629)", status_en: "Connected \xB7 HL7 over MLLP (simulation)", message_at: feed.last_message_at || null } : { status: "cut", status_ar: "\u0645\u0642\u0637\u0648\u0639 \xB7 \u0644\u0627 \u062A\u0635\u0644 \u0631\u0633\u0627\u0626\u0644 \u062D\u0643\u064A\u0645", status_en: "Cut \xB7 no Hakeem messages arrive", message_at: feed.last_message_at || null }
            };
          }
          return {
            id: h.id,
            name_ar: h.name_ar,
            name_en: h.name_en || "Hospital " + h.id,
            self: false,
            units: [Object.assign({}, UNIT, {
              capacity: h.capacity,
              ratio: h.ratio,
              roster: { day: h.rosterDay, eve: h.rosterEve, night: h.rosterNight },
              census_now: nh && Number.isInteger(nh.census_now) ? nh.census_now : h.census
            })],
            data: { kind: "assumption", fresh: null, data_at: null },
            integration: { status: "demo", status_ar: "\u0645\u0633\u062A\u0634\u0641\u0649 \u0648\u0647\u0645\u064A \u0644\u0644\u0639\u0631\u0636: \u0644\u0627 \u062A\u0643\u0627\u0645\u0644 \u062D\u0642\u064A\u0642\u064A\u060C \u0648\u0643\u0644 \u0623\u0631\u0642\u0627\u0645\u0647 \u0627\u0641\u062A\u0631\u0627\u0636", status_en: "A fictional hospital for the demo: no real integration; every number is an assumption", message_at: null }
          };
        });
      }
      module.exports = { health, hospitals, lastCheck, model, APP_VERSION };
    }
  });

  // src/server/audit.js
  var require_audit = __commonJS({
    "src/server/audit.js"(exports, module) {
      "use strict";
      init_globals();
      var ROLES = ["ems", "icu", "nursing", "beds", "admin", "super"];
      var PLATFORM = ["server_start", "server_stop", "error"];
      var ROLE_OF = {
        prealert: "ems",
        prealert_cancel: "ems",
        prealert_update: "ems",
        reconcile: "icu",
        or_reconcile: "icu",
        or_correct: "icu",
        request: "icu",
        request_start: "icu",
        request_cancel: "icu",
        request_assign: "nursing",
        request_confirm: "nursing",
        whatif: "nursing",
        alert_ack: "nursing",
        transfer: "beds",
        transfer_stage: "beds",
        settings: "admin",
        user_role: "admin",
        user_active: "admin",
        orlist: "super",
        census: "super"
      };
      var CARD_ROLE = { tonight: "icu", nursing: "nursing", network: "beds" };
      var TECH = ["seq", "at", "actor", "mode"];
      var network = require_network();
      var i18n = { ar: require_ar(), en: require_en() };
      var STAGE = {
        proposed: ["\u0645\u0642\u062A\u0631\u062D", "proposed"],
        awaiting_receiver: ["\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0642\u0628\u0648\u0644 \u0627\u0644\u0645\u0633\u062A\u0634\u0641\u0649 \u0627\u0644\u0645\u0633\u062A\u0642\u0628\u0644", "awaiting the receiving hospital"],
        accepted: ["\u0645\u0642\u0628\u0648\u0644 \u0648\u0645\u062D\u062C\u0648\u0632", "accepted and booked"],
        awaiting_transport: ["\u0628\u0627\u0646\u062A\u0638\u0627\u0631 \u0627\u0644\u0646\u0642\u0644", "awaiting transport"],
        departed: ["\u063A\u0627\u062F\u0631", "departed"],
        arrived: ["\u0648\u0635\u0644", "arrived"],
        complete: ["\u0645\u0643\u062A\u0645\u0644", "complete"],
        cancelled: ["\u0645\u0644\u063A\u0649", "cancelled"]
      };
      var OR_REASON = { entry_error: ["\u062E\u0637\u0623 \u0625\u062F\u062E\u0627\u0644", "entry error"], or_update: ["\u062A\u062D\u062F\u064A\u062B \u0645\u0646 \u063A\u0631\u0641\u0629 \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A", "update from the OR"], late_cancel: ["\u0625\u0644\u063A\u0627\u0621 \u0645\u062A\u0623\u062E\u0631", "late cancellation"] };
      var stage = (v, k) => STAGE[v] ? STAGE[v][k] : "\u2014";
      var hosp = (v, k) => {
        const h = network.hospitals.find((x) => x.id === v);
        return h ? k === 0 ? h.name_ar : h.name_en || "Hospital " + h.id : "\u2014";
      };
      var roleName = (v, k) => ROLES.includes(v) ? i18n[k === 0 ? "ar" : "en"]["role." + v + ".name"] || v : "\u2014";
      function roleOf(r) {
        if (r.event === "decision") return r.request_id ? "nursing" : CARD_ROLE[r.card] || null;
        if (ROLE_OF[r.event]) return ROLE_OF[r.event];
        if (ROLES.includes(r.role)) return r.role;
        if (/^prealert|^signal_/.test(r.event)) return "ems";
        if (/^request_/.test(r.event)) return "nursing";
        if (/^transfer/.test(r.event)) return "beds";
        if (/^or_/.test(r.event)) return "icu";
        return null;
      }
      var n = (v) => typeof v === "number" && Number.isFinite(v) ? String(v) : "\u2014";
      var id = (v) => typeof v === "string" && /^[A-Z]{1,2}-?\d{1,6}$/.test(v) ? v : "\u2014";
      var pct = (v) => typeof v === "number" && Number.isFinite(v) ? v + "%" : "\u2014";
      var sum = (c) => c && typeof c === "object" ? ["red", "yellow", "green"].reduce((a, k) => a + (typeof c[k] === "number" ? c[k] : 0), 0) : null;
      var yes = (d) => d === "approve";
      function words(r) {
        switch (r.event) {
          case "prealert": {
            const c = r.counts || {};
            return [
              "\u0646\u062F\u0627\u0621 \u0645\u0646 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A: " + n(sum(c)) + " \u0645\u0635\u0627\u0628\u064A\u0646 (\u0623\u062D\u0645\u0631 " + n(c.red) + "\u060C \u0623\u0635\u0641\u0631 " + n(c.yellow) + "\u060C \u0623\u062E\u0636\u0631 " + n(c.green) + ")\u060C \u0627\u0644\u0648\u0635\u0648\u0644 \u062E\u0644\u0627\u0644 " + n(r.eta_min) + " \u062F\u0642\u064A\u0642\u0629 \xB7 " + id(r.signal_id),
              "Civil Defence call: " + n(sum(c)) + " casualties (red " + n(c.red) + ", yellow " + n(c.yellow) + ", green " + n(c.green) + "), arriving in " + n(r.eta_min) + " min \xB7 " + id(r.signal_id)
            ];
          }
          case "prealert_cancel":
            return ["\u0623\u0644\u063A\u0649 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A \u0627\u0644\u0646\u062F\u0627\u0621 " + id(r.signal_id), "Civil Defence cancelled call " + id(r.signal_id)];
          case "prealert_update":
            return ["\u062D\u062F\u0651\u062B \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A \u0627\u0644\u0646\u062F\u0627\u0621 " + id(r.replaces || r.signal_id) + " \u0628\u0646\u062F\u0627\u0621 \u062C\u062F\u064A\u062F " + id(r.signal_id), "Civil Defence updated call " + id(r.replaces || r.signal_id) + " with a new call " + id(r.signal_id)];
          case "reconcile":
            return ["\u0633\u064F\u062C\u0651\u0644 \u0648\u0635\u0648\u0644 " + n(r.arrived) + " \u0645\u0646 " + n(r.total) + " \xB7 " + id(r.signal_id), "Arrivals recorded: " + n(r.arrived) + " of " + n(r.total) + " \xB7 " + id(r.signal_id)];
          case "or_reconcile":
            return ["\u0633\u064F\u062C\u0651\u0644 \u0625\u0644\u063A\u0627\u0621 " + n(r.cancelled) + " \u0645\u0646 " + n(r.total) + " \u0639\u0645\u0644\u064A\u0627\u062A \xB7 " + id(r.list_id), "OR cancellations recorded: " + n(r.cancelled) + " of " + n(r.total) + " \xB7 " + id(r.list_id)];
          case "or_correct": {
            const why = OR_REASON[r.reason];
            return [
              "\u062A\u0635\u062D\u064A\u062D \u0625\u0644\u063A\u0627\u0621\u0627\u062A \u0627\u0644\u0639\u0645\u0644\u064A\u0627\u062A \u0645\u0646 " + n(r.from) + " \u0625\u0644\u0649 " + n(r.to) + " \u0645\u0646 " + n(r.total) + (why ? " (" + why[0] + ")" : "") + " \xB7 " + id(r.list_id),
              "OR cancellations corrected from " + n(r.from) + " to " + n(r.to) + " of " + n(r.total) + (why ? " (" + why[1] + ")" : "") + " \xB7 " + id(r.list_id)
            ];
          }
          case "request":
            return ["\u0637\u0644\u0628 \u0645\u0645\u0631\u0636 \u0625\u0636\u0627\u0641\u064A (" + n(r.extra) + ") \u0644\u0645\u0646\u0627\u0648\u0628\u0629 " + (r.shift_key || "\u2014") + " \xB7 " + id(r.request_id), "Extra nurse requested (" + n(r.extra) + ") for the " + (r.shift_key || "\u2014") + " shift \xB7 " + id(r.request_id)];
          case "decision":
            if (r.request_id) return [(yes(r.decision) ? "\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0639\u0644\u0649 \u0627\u0644\u0637\u0644\u0628 " : "\u0631\u0641\u0636 \u0627\u0644\u0637\u0644\u0628 ") + id(r.request_id), "Request " + id(r.request_id) + (yes(r.decision) ? " approved" : " declined")];
            return [(yes(r.decision) ? "\u0645\u0648\u0627\u0641\u0642\u0629" : "\u0631\u0641\u0636") + " \u0639\u0644\u0649 \u0628\u0637\u0627\u0642\u0629 \u0627\u0644\u0642\u0631\u0627\u0631", "Decision card " + (yes(r.decision) ? "approved" : "declined")];
          case "request_assign":
            return ["\u062A\u062E\u0635\u064A\u0635 \u0627\u0644\u0645\u0645\u0631\u0636 " + id(r.nurse_id) + " \u0644\u0644\u0637\u0644\u0628 " + id(r.request_id), "Nurse " + id(r.nurse_id) + " assigned to request " + id(r.request_id)];
          case "request_confirm":
            return ["\u062A\u0623\u0643\u064A\u062F \u0627\u0644\u062A\u0643\u0644\u064A\u0641 \u0644\u0644\u0637\u0644\u0628 " + id(r.request_id), "Assignment confirmed for request " + id(r.request_id)];
          case "request_start":
            return ["\u0645\u0628\u0627\u0634\u0631\u0629 \u0627\u0644\u0645\u0646\u0627\u0648\u0628\u0629 \u0644\u0644\u0637\u0644\u0628 " + id(r.request_id), "Shift started for request " + id(r.request_id)];
          case "request_cancel":
            return ["\u0625\u0644\u063A\u0627\u0621 \u0627\u0644\u0637\u0644\u0628 " + id(r.request_id), "Request " + id(r.request_id) + " cancelled"];
          case "alert": {
            const hot = r.level === "critical" || r.level === "urgent", p = typeof r.p_short === "number";
            return [(hot ? "\u062A\u0646\u0628\u064A\u0647 \u062D\u0631\u062C" : "\u062A\u0646\u0628\u064A\u0647") + " \u0644\u0645\u0646\u0627\u0648\u0628\u0629 " + (r.shift_key || "\u2014") + (p ? ": \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 " + pct(r.p_short) : ""), (hot ? "Critical alert" : "Alert") + " for the " + (r.shift_key || "\u2014") + " shift" + (p ? ": shortfall odds " + pct(r.p_short) : "")];
          }
          case "alert_close":
            return ["\u0623\u064F\u063A\u0644\u0642 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 " + id(r.alert_id) + (typeof r.p_short === "number" ? ": \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 " + pct(r.p_short) : ""), "Alert " + id(r.alert_id) + " closed" + (typeof r.p_short === "number" ? ": shortfall odds " + pct(r.p_short) : "")];
          case "alert_ack":
            return ["\u0627\u0633\u062A\u0644\u0627\u0645 \u0627\u0644\u062A\u0646\u0628\u064A\u0647 " + id(r.alert_id), "Alert " + id(r.alert_id) + " acknowledged"];
          case "whatif":
            return ["\u062A\u062C\u0631\u0628\u0629 \xAB\u0645\u0627\u0630\u0627 \u0644\u0648\xBB: \u0644\u0627 \u064A\u062A\u063A\u064A\u0651\u0631 \u0634\u064A\u0621 \u0641\u064A \u0627\u0644\u062E\u0637\u0629", "What-if run: nothing in the plan changes"];
          case "settings":
            if (r.what === "units") {
              const ro = Array.isArray(r.roster) ? r.roster.map(n).join("/") : "\u2014";
              return ["\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u0648\u062D\u062F\u0627\u062A \u0648\u0627\u0644\u062C\u062F\u0627\u0648\u0644: " + n(r.capacity) + " \u0633\u0631\u064A\u0631\u064B\u0627\u060C \u0645\u0645\u0631\u0636 \u0644\u0643\u0644 " + n(r.ratio) + "\u060C \u0627\u0644\u062C\u062F\u0627\u0648\u0644 " + ro, "Units and rosters changed: " + n(r.capacity) + " beds, 1 nurse per " + n(r.ratio) + ", rosters " + ro];
            }
            return ["\u062A\u0639\u062F\u064A\u0644 \u0627\u0644\u062A\u062E\u0637\u064A\u0637 \u0648\u0627\u0644\u062A\u0646\u0628\u064A\u0647\u0627\u062A" + (typeof r.level === "number" ? " (P" + Math.round(r.level * 100) + ")" : ""), "Planning and alerts changed" + (typeof r.level === "number" ? " (P" + Math.round(r.level * 100) + ")" : "")];
          case "transfer":
            return [(yes(r.decision) ? "\u0627\u0644\u0645\u0648\u0627\u0641\u0642\u0629 \u0639\u0644\u0649 \u0646\u0642\u0644 " + n(r.count) + " \u0625\u0644\u0649 " : "\u0631\u0641\u0636 \u0627\u0644\u0646\u0642\u0644 \u0625\u0644\u0649 ") + hosp(r.to, 0) + " \xB7 " + id(r.transfer_id), (yes(r.decision) ? "Transfer of " + n(r.count) + " to " : "Transfer to ") + hosp(r.to, 1) + (yes(r.decision) ? " approved" : " declined") + " \xB7 " + id(r.transfer_id)];
          case "transfer_stage":
            return ["\u0627\u0644\u0646\u0642\u0644 \u0625\u0644\u0649 " + hosp(r.to, 0) + ": " + stage(r.stage, 0) + " \xB7 " + id(r.transfer_id), "Transfer to " + hosp(r.to, 1) + ": " + stage(r.stage, 1) + " \xB7 " + id(r.transfer_id)];
          case "orlist":
            return ["\u0642\u0627\u0626\u0645\u0629 \u0639\u0645\u0644\u064A\u0627\u062A \u0645\u0646 \u062D\u0643\u064A\u0645 (\u0645\u062D\u0627\u0643\u0627\u0629): " + n(r.ops) + " \u0639\u0645\u0644\u064A\u0627\u062A \xB7 " + id(r.list_id), "OR list from Hakeem (simulated): " + n(r.ops) + " operations \xB7 " + id(r.list_id)];
          case "census":
            return ["\u062A\u062D\u062F\u064A\u062B \u0625\u0634\u063A\u0627\u0644 \u0645\u0646 \u062D\u0643\u064A\u0645 (\u0645\u062D\u0627\u0643\u0627\u0629): \u062F\u062E\u0648\u0644 " + n(r.admitted) + "\u060C \u062E\u0631\u0648\u062C " + n(r.discharged) + " \xB7 " + id(r.batch_id), "Census update from Hakeem (simulated): " + n(r.admitted) + " in, " + n(r.discharged) + " out \xB7 " + id(r.batch_id)];
          case "hl7":
            return ["\u0631\u0633\u0627\u0644\u0629 HL7 \u0648\u0627\u0631\u062F\u0629 (" + (r.type || "\u2014") + ")\u060C \u0627\u0644\u0631\u062F " + (r.ack || "\u2014"), "HL7 message in (" + (r.type || "\u2014") + "), answered " + (r.ack || "\u2014")];
          case "forecast":
            return ["\u062D\u064F\u0633\u0628 \u0627\u0644\u062A\u0648\u0642\u0639 \u0645\u0646 \u062C\u062F\u064A\u062F" + (r.tonight ? ": \u0627\u062D\u062A\u0645\u0627\u0644 \u0627\u0644\u0646\u0642\u0635 \u0627\u0644\u0644\u064A\u0644\u0629 " + pct(r.tonight.p_short) : ""), "Forecast recomputed" + (r.tonight ? ": tonight's shortfall odds " + pct(r.tonight.p_short) : "")];
          case "feed":
            return r.connected ? ["\u0639\u0627\u062F \u062E\u0637 \u062D\u0643\u064A\u0645", "Hakeem feed restored"] : ["\u0642\u064F\u0637\u0639 \u062E\u0637 \u062D\u0643\u064A\u0645 (\u062A\u062C\u0631\u0628\u0629 \u0627\u0644\u0623\u062F\u0648\u0627\u0631)", "Hakeem feed cut (demo)"];
          case "reset":
            return ["\u0623\u064F\u0639\u064A\u062F\u062A \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629 \u0625\u0644\u0649 \u0628\u062F\u0627\u064A\u062A\u0647\u0627", "Simulation reset"];
          case "user_role":
            return ["\u062A\u063A\u064A\u064A\u0631 \u062F\u0648\u0631 \u0627\u0644\u062D\u0633\u0627\u0628 " + id(r.user_id) + " \u0645\u0646 \xAB" + roleName(r.from, 0) + "\xBB \u0625\u0644\u0649 \xAB" + roleName(r.to, 0) + "\xBB (\u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637)", "Account " + id(r.user_id) + " role changed from " + roleName(r.from, 1) + " to " + roleName(r.to, 1) + " (this session only)"];
          case "user_active":
            return [(r.active ? "\u062A\u0641\u0639\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628 " : "\u062A\u0639\u0637\u064A\u0644 \u0627\u0644\u062D\u0633\u0627\u0628 ") + id(r.user_id) + " (\u0647\u0630\u0647 \u0627\u0644\u062C\u0644\u0633\u0629 \u0641\u0642\u0637)", "Account " + id(r.user_id) + (r.active ? " activated" : " deactivated") + " (this session only)"];
          case "server_start":
            return ["\u0628\u062F\u0621 \u062A\u0634\u063A\u064A\u0644 \u062E\u0627\u062F\u0645 \u062A\u0628\u064A\u0627\u0646", "Tebyan server started"];
          case "server_stop":
            return ["\u0625\u064A\u0642\u0627\u0641 \u062E\u0627\u062F\u0645 \u062A\u0628\u064A\u0627\u0646", "Tebyan server stopped"];
          case "error":
            return ["\u062E\u0637\u0623 \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645 (" + (r.code || "\u2014") + ")", "System error (" + (r.code || "\u2014") + ")"];
          default:
            return ["\u062D\u062F\u062B \u0641\u064A \u0627\u0644\u0646\u0638\u0627\u0645: " + String(r.event), "System event: " + String(r.event)];
        }
      }
      var FORECAST_KEYS = ["tonight", "p_short", "p10", "p50", "p80", "p90", "nurses_needed", "roster", "gap", "needed", "staffed_beds", "p_at_trigger", "p_now", "p_prev", "bed_odds"];
      function platformView(r) {
        if (!r || typeof r !== "object") return r;
        const out = {};
        for (const k of Object.keys(r)) if (!FORECAST_KEYS.includes(k)) out[k] = r[k];
        return out;
      }
      function entries(records, hospitalId, selfId, opts) {
        const self = selfId || "A";
        const out = [];
        for (const r0 of (records || []).slice().reverse()) {
          const r = opts && opts.platform ? platformView(r0) : r0;
          if (!r || typeof r !== "object" || typeof r.event !== "string") continue;
          const hospital = PLATFORM.includes(r.event) ? null : self;
          if (hospitalId && hospital !== hospitalId) continue;
          const w = words(r);
          const detail = {};
          for (const k of Object.keys(r)) if (!TECH.includes(k)) detail[k] = r[k];
          out.push({ seq: r.seq, at: r.at, role: roleOf(r), hospital, event: r.event, action_ar: w[0], action_en: w[1], detail });
        }
        return out;
      }
      module.exports = { entries, roleOf, words, platformView, FORECAST_KEYS };
    }
  });

  // src/sim/ems/parser.js
  var require_parser = __commonJS({
    "src/sim/ems/parser.js"(exports, module) {
      "use strict";
      init_globals();
      var AR_NUM = {
        "\u0635\u0641\u0631": 0,
        "\u0648\u0644\u0627": 0,
        "\u0648\u0627\u062D\u062F": 1,
        "\u0648\u062D\u062F\u0629": 1,
        "\u0648\u0627\u062D\u062F\u0629": 1,
        "\u0627\u062B\u0646\u064A\u0646": 2,
        "\u0627\u062B\u0646\u062A\u064A\u0646": 2,
        "\u0627\u062B\u0646\u0627\u0646": 2,
        "\u0625\u062B\u0646\u064A\u0646": 2,
        "\u062B\u0646\u062A\u064A\u0646": 2,
        "\u062B\u0644\u0627\u062B": 3,
        "\u062B\u0644\u0627\u062B\u0629": 3,
        "\u062A\u0644\u0627\u062A": 3,
        "\u0623\u0631\u0628\u0639": 4,
        "\u0623\u0631\u0628\u0639\u0629": 4,
        "\u0627\u0631\u0628\u0639": 4,
        "\u0627\u0631\u0628\u0639\u0629": 4,
        "\u062E\u0645\u0633": 5,
        "\u062E\u0645\u0633\u0629": 5,
        "\u0633\u062A": 6,
        "\u0633\u062A\u0629": 6,
        "\u0633\u0628\u0639": 7,
        "\u0633\u0628\u0639\u0629": 7,
        "\u062B\u0645\u0627\u0646": 8,
        "\u062B\u0645\u0627\u0646\u064A": 8,
        "\u062B\u0645\u0627\u0646\u064A\u0629": 8,
        "\u062A\u0645\u0627\u0646\u064A\u0629": 8,
        "\u062A\u0633\u0639": 9,
        "\u062A\u0633\u0639\u0629": 9,
        "\u0639\u0634\u0631": 10,
        "\u0639\u0634\u0631\u0629": 10,
        "\u0627\u062D\u062F\u0639\u0634": 11,
        "\u0625\u062D\u062F\u0639\u0634": 11,
        "\u0627\u0637\u0646\u0639\u0634": 12,
        "\u062B\u0644\u0637\u0639\u0634": 13,
        "\u0627\u0631\u0628\u0639\u0637\u0639\u0634": 14,
        "\u062E\u0645\u0633\u0637\u0639\u0634": 15,
        "\u0633\u062A\u0637\u0639\u0634": 16,
        "\u0633\u0628\u0639\u0637\u0639\u0634": 17,
        "\u062B\u0645\u0646\u0637\u0639\u0634": 18,
        "\u062A\u0633\u0639\u0637\u0639\u0634": 19,
        "\u0639\u0634\u0631\u064A\u0646": 20
      };
      var EN_NUM = {
        zero: 0,
        no: 0,
        none: 0,
        one: 1,
        two: 2,
        three: 3,
        four: 4,
        five: 5,
        six: 6,
        seven: 7,
        eight: 8,
        nine: 9,
        ten: 10,
        eleven: 11,
        twelve: 12,
        thirteen: 13,
        fourteen: 14,
        fifteen: 15,
        sixteen: 16,
        seventeen: 17,
        eighteen: 18,
        nineteen: 19,
        twenty: 20
      };
      var TRIAGE = {
        "\u062D\u0631\u062C\u0629": "red",
        "\u062D\u0631\u062C": "red",
        "\u062E\u0637\u0631\u0629": "red",
        "\u0645\u062A\u0648\u0633\u0637\u0629": "yellow",
        "\u0645\u062A\u0648\u0633\u0637": "yellow",
        "\u0628\u0633\u064A\u0637\u0629": "green",
        "\u0628\u0633\u064A\u0637": "green",
        critical: "red",
        serious: "red",
        moderate: "yellow",
        minor: "green"
      };
      var CAUSES = [
        ["FIRE", ["\u062D\u0631\u064A\u0642", "fire"]],
        ["RTA", ["\u062D\u0627\u062F\u062B \u0633\u064A\u0631", "traffic", "collision", "crash"]],
        ["COLLAPSE", ["\u0627\u0646\u0647\u064A\u0627\u0631", "collapse"]],
        ["HAZMAT", ["\u062A\u0633\u0631\u0651\u0628 \u063A\u0627\u0632", "\u062A\u0633\u0631\u0628 \u063A\u0627\u0632", "\u063A\u0627\u0632", "gas", "hazmat"]]
      ];
      var REASONS = {
        missing: ["\u0644\u0645 \u064A\u064F\u0630\u0643\u0631 \u0641\u064A \u0627\u0644\u0646\u062F\u0627\u0621: {f}. \u0644\u0627 \u064A\u064F\u0631\u0633\u0644 \u0634\u064A\u0621.", "The call does not say: {f}. Nothing is sent."],
        sum: ["\u0627\u0644\u0645\u062C\u0645\u0648\u0639 {t} \u0644\u0627 \u064A\u0633\u0627\u0648\u064A {r} + {y} + {g}. \u0644\u0627 \u064A\u064F\u0631\u0633\u0644 \u0634\u064A\u0621.", "The total {t} is not {r} + {y} + {g}. Nothing is sent."],
        twice: ["\u0630\u064F\u0643\u0631\u062A {f} \u0645\u0631\u062A\u064A\u0646. \u0644\u0627 \u064A\u064F\u0631\u0633\u0644 \u0634\u064A\u0621.", "{f} is given twice. Nothing is sent."]
      };
      var FIELD = {
        cause: ["\u0627\u0644\u0633\u0628\u0628", "the cause"],
        total: ["\u0639\u062F\u062F \u0627\u0644\u0645\u0635\u0627\u0628\u064A\u0646", "the number injured"],
        red: ["\u0627\u0644\u062D\u0627\u0644\u0627\u062A \u0627\u0644\u062D\u0631\u062C\u0629", "the critical"],
        yellow: ["\u0627\u0644\u062D\u0627\u0644\u0627\u062A \u0627\u0644\u0645\u062A\u0648\u0633\u0637\u0629", "the moderate"],
        green: ["\u0627\u0644\u062D\u0627\u0644\u0627\u062A \u0627\u0644\u0628\u0633\u064A\u0637\u0629", "the minor"],
        eta_min: ["\u0648\u0642\u062A \u0627\u0644\u0648\u0635\u0648\u0644", "the arrival time"]
      };
      function words(text) {
        return String(text).split(/\s+/).filter(Boolean).map((w, i) => ({
          i,
          raw: w,
          w: w.replace(/[،,.:;!?؟"«»()]/g, "").replace(/[ً-ْٰ]/g, "").toLowerCase()
        }));
      }
      function numberAt(ws, k) {
        const x = ws[k];
        if (!x) return null;
        if (/^\d+$/.test(x.w)) return { n: Number(x.w), from: k, to: k };
        let w = x.w;
        if (Object.prototype.hasOwnProperty.call(EN_NUM, w)) return { n: EN_NUM[w], from: k, to: k };
        if (w.startsWith("\u0648") && w !== "\u0648\u0644\u0627" && Object.prototype.hasOwnProperty.call(AR_NUM, w.slice(1))) w = w.slice(1);
        if (Object.prototype.hasOwnProperty.call(AR_NUM, w)) {
          const next = ws[k + 1] && ws[k + 1].w;
          if (AR_NUM[w] > 0 && AR_NUM[w] < 10 && (next === "\u0639\u0634\u0631" || next === "\u0639\u0634\u0631\u0629")) return { n: 10 + AR_NUM[w], from: k, to: k + 1 };
          return { n: AR_NUM[w], from: k, to: k };
        }
        if (/^(forty|thirty|twenty)-?(five)?$/.test(w)) return null;
        return null;
      }
      function parse(text, lang) {
        const L = lang === "en" ? 1 : 0;
        const ws = words(text);
        const joined = ws.map((x) => x.w).join(" ");
        const out = { cause: null, total: null, red: null, yellow: null, green: null, eta_min: null };
        const spans = {};
        for (const [code, keys] of CAUSES) {
          const key = keys.find((k) => joined.includes(k));
          if (key && !out.cause) {
            out.cause = code;
            const first = key.split(" ")[0];
            const at = ws.findIndex((x) => x.w.includes(first));
            spans.cause = [at, at + key.split(" ").length - 1];
          }
        }
        ws.forEach((x, k) => {
          if (/^(مصاب|مصابين|مصابا|مصابًا|مصابون|injured|casualties|patients)$/.test(x.w)) {
            const two = numberAt(ws, k - 2);
            const n = two && two.to === k - 1 ? two : numberAt(ws, k - 1);
            if (n && out.total === null) {
              out.total = n.n;
              spans.total = [n.from, k];
            }
          }
        });
        const seen = {};
        for (let k = 0; k < ws.length; k++) {
          const n = numberAt(ws, k);
          if (!n) continue;
          for (let j = n.to + 1; j <= n.to + 2 && j < ws.length; j++) {
            const t = TRIAGE[ws[j].w];
            if (t) {
              if (seen[t]) return { ok: false, reason: REASONS.twice[L].replace("{f}", FIELD[t][L]), reason_ar: REASONS.twice[0].replace("{f}", FIELD[t][0]), reason_en: REASONS.twice[1].replace("{f}", FIELD[t][1]) };
              seen[t] = true;
              out[t] = n.n;
              spans[t] = [n.from, j];
              break;
            }
          }
        }
        const etaRules = [
          [/ثلاث ارباع الساعة|ثلاث أرباع الساعة|ثلاث ارباع ساعة|forty-five minutes|forty five minutes|45 minutes/, 45, 3],
          [/ربع ساعة|fifteen minutes|15 minutes/, 15, 2],
          [/نص ساعة|نصف ساعة|thirty minutes|half an hour|30 minutes/, 30, 2],
          [/خلال ساعة|in one hour|in an hour|one hour|60 minutes/, 60, 2]
        ];
        for (const [re, min, len] of etaRules) {
          const m = re.exec(joined);
          if (m) {
            out.eta_min = min;
            const before = joined.slice(0, m.index).split(" ").filter(Boolean).length;
            spans.eta_min = [before, before + len - 1];
            break;
          }
        }
        const missing = Object.keys(out).filter((k) => out[k] === null);
        if (missing.length) {
          const list = (l) => missing.map((k) => FIELD[k][l]).join(l ? ", " : "\u060C ");
          return { ok: false, reason: REASONS.missing[L].replace("{f}", list(L)), reason_ar: REASONS.missing[0].replace("{f}", list(0)), reason_en: REASONS.missing[1].replace("{f}", list(1)) };
        }
        if (out.red + out.yellow + out.green !== out.total) {
          const fill = (s) => s.replace("{t}", out.total).replace("{r}", out.red).replace("{y}", out.yellow).replace("{g}", out.green);
          return { ok: false, reason: fill(REASONS.sum[L]), reason_ar: fill(REASONS.sum[0]), reason_en: fill(REASONS.sum[1]) };
        }
        return { ok: true, counts: { cause: out.cause, red: out.red, yellow: out.yellow, green: out.green, eta_min: out.eta_min }, total: out.total, spans };
      }
      module.exports = { parse, words };
    }
  });

  // console/audio/calls.json
  var require_calls2 = __commonJS({
    "console/audio/calls.json"(exports, module) {
      module.exports = {
        generated: "2026-12-03T04:12:12.714Z",
        note: "Synthetic voices: Arabic from Gemini 3.8 Flash TTS (Gemini API, Jordanian-dialect style prompt; Orus for the calls, Arlo for the hospital desk), English from Piper TTS (offline). Simulated calls for the demo; transcripts stay on the Civil Defence side.",
        lead_in: 0.25,
        timing: "Arabic: word times from faster-whisper large-v3 word timestamps on each take, aligned to the script. English: each phrase synthesised and measured on its own; words placed inside a phrase by phoneme count (Piper/eSpeak). Seconds from file start.",
        desk: [
          {
            file: "audio/desk-ar-a.mp3",
            text: "\u0648\u0635\u0644\u060C \u062D\u0648\u0651\u0644.",
            voice: "gemini-3.8-flash-tts:Arlo",
            voice_fx: null,
            voice_label_ar: "\u0622\u0631\u0644\u0648 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
            voice_label_en: "Arlo \xB7 AI voice (Gemini)",
            duration: 1.56,
            words: [
              {
                w: "\u0648\u0635\u0644\u060C",
                t0: 0.25,
                t1: 0.49
              },
              {
                w: "\u062D\u0648\u0651\u0644.",
                t0: 0.49,
                t1: 0.97
              }
            ],
            measure: {
              lufs: -16.3,
              peak_dbfs: -1.2,
              true_peak_dbtp: -1.1
            }
          },
          {
            file: "audio/desk-ar-b.mp3",
            text: "\u0648\u0635\u0644\u060C \u062D\u0648\u0651\u0644.",
            voice: "gemini-3.8-flash-tts:Arlo",
            voice_fx: null,
            voice_label_ar: "\u0622\u0631\u0644\u0648 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
            voice_label_en: "Arlo \xB7 AI voice (Gemini)",
            duration: 1.72,
            words: [
              {
                w: "\u0648\u0635\u0644\u060C",
                t0: 0.25,
                t1: 0.55
              },
              {
                w: "\u062D\u0648\u0651\u0644.",
                t0: 0.55,
                t1: 1.09
              }
            ],
            measure: {
              lufs: -16.8,
              peak_dbfs: -1.1,
              true_peak_dbtp: -1.1
            }
          },
          {
            file: "audio/desk-en-a.mp3",
            text: "Copy, over.",
            voice: "en_US-ryan-high",
            voice_fx: null,
            voice_label_ar: "\u0631\u0627\u064A\u0627\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
            voice_label_en: "Ryan \xB7 synthetic voice",
            duration: 1.57,
            words: [
              {
                w: "Copy,",
                t0: 0.25,
                t1: 0.51
              },
              {
                w: "over.",
                t0: 0.66,
                t1: 1.17
              }
            ],
            measure: {
              lufs: -16,
              peak_dbfs: -2.3,
              true_peak_dbtp: -2.2
            }
          },
          {
            file: "audio/desk-en-b.mp3",
            text: "Copy, over.",
            voice: "en_GB-alan-medium",
            voice_fx: null,
            voice_label_ar: "\u0622\u0644\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
            voice_label_en: "Alan \xB7 synthetic voice",
            duration: 1.64,
            words: [
              {
                w: "Copy,",
                t0: 0.25,
                t1: 0.68
              },
              {
                w: "over.",
                t0: 0.85,
                t1: 1.24
              }
            ],
            measure: {
              lufs: -16,
              peak_dbfs: -1.4,
              true_peak_dbtp: -1.4
            }
          }
        ],
        calls: [
          {
            n: 1,
            cause: "FIRE",
            red: 2,
            yellow: 3,
            green: 1,
            eta_min: 30,
            stage: true,
            ar: {
              file: "audio/call-1-ar.mp3",
              voice: "gemini-3.8-flash-tts:Orus",
              voice_fx: null,
              voice_label_ar: "\u0623\u0648\u0631\u0633 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
              voice_label_en: "Orus \xB7 AI voice (Gemini)",
              synthetic: true,
              duration: 9.22,
              text: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0647\u0648\u0646 \u0625\u0633\u0639\u0627\u0641 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A. \u0645\u0639\u0646\u0627 \u062D\u0631\u064A\u0642\u060C \u0633\u062A\u0629 \u0645\u0635\u0627\u0628\u064A\u0646: \u0627\u062B\u0646\u064A\u0646 \u062D\u0627\u0644\u062A\u0647\u0645 \u062D\u0631\u062C\u0629\u060C \u062B\u0644\u0627\u062B\u0629 \u0645\u062A\u0648\u0633\u0637\u0629\u060C \u0648\u0648\u0627\u062D\u062F \u0628\u0633\u064A\u0637. \u0648\u0627\u0635\u0644\u064A\u0646 \u062E\u0644\u0627\u0644 \u0646\u0635 \u0633\u0627\u0639\u0629. \u062D\u0648\u0651\u0644.",
              words: [
                {
                  w: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C",
                  t0: 0.25,
                  t1: 0.71
                },
                {
                  w: "\u0647\u0648\u0646",
                  t0: 0.71,
                  t1: 1.09
                },
                {
                  w: "\u0625\u0633\u0639\u0627\u0641",
                  t0: 1.09,
                  t1: 1.39
                },
                {
                  w: "\u0627\u0644\u062F\u0641\u0627\u0639",
                  t0: 1.39,
                  t1: 1.73
                },
                {
                  w: "\u0627\u0644\u0645\u062F\u0646\u064A.",
                  t0: 1.73,
                  t1: 2.15
                },
                {
                  w: "\u0645\u0639\u0646\u0627",
                  t0: 2.15,
                  t1: 2.55
                },
                {
                  w: "\u062D\u0631\u064A\u0642\u060C",
                  t0: 2.55,
                  t1: 2.93
                },
                {
                  w: "\u0633\u062A\u0629",
                  t0: 2.93,
                  t1: 3.27
                },
                {
                  w: "\u0645\u0635\u0627\u0628\u064A\u0646:",
                  t0: 3.27,
                  t1: 3.77
                },
                {
                  w: "\u0627\u062B\u0646\u064A\u0646",
                  t0: 3.77,
                  t1: 4.19
                },
                {
                  w: "\u062D\u0627\u0644\u062A\u0647\u0645",
                  t0: 4.19,
                  t1: 4.55
                },
                {
                  w: "\u062D\u0631\u062C\u0629\u060C",
                  t0: 4.55,
                  t1: 4.97
                },
                {
                  w: "\u062B\u0644\u0627\u062B\u0629",
                  t0: 4.97,
                  t1: 5.45
                },
                {
                  w: "\u0645\u062A\u0648\u0633\u0637\u0629\u060C",
                  t0: 5.45,
                  t1: 6.05
                },
                {
                  w: "\u0648\u0648\u0627\u062D\u062F",
                  t0: 6.05,
                  t1: 6.49
                },
                {
                  w: "\u0628\u0633\u064A\u0637.",
                  t0: 6.49,
                  t1: 6.93
                },
                {
                  w: "\u0648\u0627\u0635\u0644\u064A\u0646",
                  t0: 6.93,
                  t1: 7.39
                },
                {
                  w: "\u062E\u0644\u0627\u0644",
                  t0: 7.39,
                  t1: 7.67
                },
                {
                  w: "\u0646\u0635",
                  t0: 7.67,
                  t1: 7.81
                },
                {
                  w: "\u0633\u0627\u0639\u0629.",
                  t0: 7.81,
                  t1: 8.17
                },
                {
                  w: "\u062D\u0648\u0651\u0644.",
                  t0: 8.17,
                  t1: 8.59
                }
              ],
              peaks: [
                0.12,
                0.02,
                0.14,
                0.2,
                0.62,
                0.36,
                0.64,
                0.24,
                0.05,
                0.07,
                0.62,
                0.75,
                0.51,
                0.76,
                0.53,
                0.28,
                0.43,
                0.68,
                0.62,
                0.81,
                0.53,
                0.51,
                0.11,
                0.04,
                0.04,
                0.62,
                0.78,
                0.62,
                0.62,
                0.55,
                0.03,
                0.05,
                0.03,
                0.41,
                0.23,
                0.62,
                0.7,
                0.52,
                0.54,
                0.06,
                0.03,
                0.02,
                0.41,
                0.88,
                0.51,
                0.69,
                0.68,
                0.56,
                0.4,
                0.72,
                0.28,
                0.35,
                0.04,
                0.04,
                0.54,
                0.97,
                0.45,
                0.85,
                0.56,
                0.89,
                0.18,
                0.44,
                0.84,
                0.16,
                0.1,
                0.86,
                1,
                0.73,
                0.2,
                0.48,
                0.35,
                0.38,
                0.05,
                0.08,
                0.52,
                0.67,
                0.39,
                0.68,
                0.41,
                0.99,
                0.75,
                0.48,
                0.53,
                0.77,
                0.51,
                0.04,
                0.07,
                0.46,
                0.81,
                0.91,
                0.21,
                0.03,
                0.1,
                0.2,
                0.03,
                0
              ],
              desk: {
                file: "audio/desk-ar-b.mp3",
                text: "\u0648\u0635\u0644\u060C \u062D\u0648\u0651\u0644.",
                voice: "gemini-3.8-flash-tts:Arlo",
                voice_fx: null,
                voice_label_ar: "\u0622\u0631\u0644\u0648 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
                voice_label_en: "Arlo \xB7 AI voice (Gemini)",
                duration: 1.72
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3.1,
                true_peak_dbtp: -3.1
              }
            },
            en: {
              file: "audio/call-1-en.mp3",
              voice: "en_US-ryan-high",
              voice_fx: null,
              voice_label_ar: "\u0631\u0627\u064A\u0627\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
              voice_label_en: "Ryan \xB7 synthetic voice",
              synthetic: true,
              duration: 10.73,
              text: "Hospital, this is Civil Defence ambulance. We have a fire, six injured: two critical, three moderate, one minor. Arriving in thirty minutes. Over.",
              words: [
                {
                  w: "Hospital,",
                  t0: 0.25,
                  t1: 0.88
                },
                {
                  w: "this",
                  t0: 1.03,
                  t1: 1.25
                },
                {
                  w: "is",
                  t0: 1.25,
                  t1: 1.39
                },
                {
                  w: "Civil",
                  t0: 1.39,
                  t1: 1.75
                },
                {
                  w: "Defence",
                  t0: 1.75,
                  t1: 2.18
                },
                {
                  w: "ambulance.",
                  t0: 2.18,
                  t1: 2.82
                },
                {
                  w: "We",
                  t0: 3.13,
                  t1: 3.36
                },
                {
                  w: "have",
                  t0: 3.36,
                  t1: 3.58
                },
                {
                  w: "a",
                  t0: 3.58,
                  t1: 3.66
                },
                {
                  w: "fire,",
                  t0: 3.66,
                  t1: 3.95
                },
                {
                  w: "six",
                  t0: 4.1,
                  t1: 4.46
                },
                {
                  w: "injured:",
                  t0: 4.46,
                  t1: 4.99
                },
                {
                  w: "two",
                  t0: 5.3,
                  t1: 5.53
                },
                {
                  w: "critical,",
                  t0: 5.53,
                  t1: 6.14
                },
                {
                  w: "three",
                  t0: 6.29,
                  t1: 6.53
                },
                {
                  w: "moderate,",
                  t0: 6.53,
                  t1: 7
                },
                {
                  w: "one",
                  t0: 7.15,
                  t1: 7.4
                },
                {
                  w: "minor.",
                  t0: 7.4,
                  t1: 7.83
                },
                {
                  w: "Arriving",
                  t0: 8.14,
                  t1: 8.65
                },
                {
                  w: "in",
                  t0: 8.65,
                  t1: 8.8
                },
                {
                  w: "thirty",
                  t0: 8.8,
                  t1: 9.17
                },
                {
                  w: "minutes.",
                  t0: 9.17,
                  t1: 9.62
                },
                {
                  w: "Over.",
                  t0: 9.93,
                  t1: 10.33
                }
              ],
              peaks: [
                0.1,
                0.02,
                0.38,
                0.93,
                0.26,
                0.48,
                0.84,
                0.38,
                0.02,
                0.66,
                0.36,
                0.32,
                0.61,
                0.67,
                0.68,
                0.43,
                0.67,
                0.29,
                0.64,
                0.74,
                0.48,
                0.7,
                0.48,
                0.05,
                0.04,
                0.03,
                0.02,
                0.02,
                0.86,
                0.77,
                0.79,
                0.34,
                0.9,
                0.8,
                0.57,
                0.05,
                0.03,
                0.07,
                0.62,
                0.11,
                0.51,
                0.67,
                0.68,
                0.38,
                0.04,
                0.02,
                0.02,
                0.24,
                0.82,
                0.31,
                0.78,
                0.57,
                0.15,
                0.71,
                0.27,
                0.02,
                0.19,
                0.87,
                0.63,
                0.89,
                0.74,
                0.59,
                0.03,
                0.02,
                0.72,
                0.62,
                0.78,
                0.66,
                0.58,
                0.29,
                0.02,
                0.02,
                0.16,
                0.67,
                1,
                0.83,
                0.71,
                0.48,
                0.36,
                0.34,
                0.83,
                0.68,
                0.59,
                0.45,
                0.04,
                0.05,
                0.02,
                0.02,
                0.19,
                0.99,
                0.65,
                0.61,
                0.04,
                0.21,
                0.05,
                0
              ],
              desk: {
                file: "audio/desk-en-b.mp3",
                text: "Copy, over.",
                voice: "en_GB-alan-medium",
                voice_fx: null,
                voice_label_ar: "\u0622\u0644\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
                voice_label_en: "Alan \xB7 synthetic voice",
                duration: 1.64
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3.2,
                true_peak_dbtp: -3.2
              }
            }
          },
          {
            n: 2,
            cause: "RTA",
            red: 1,
            yellow: 2,
            green: 1,
            eta_min: 15,
            stage: false,
            ar: {
              file: "audio/call-2-ar.mp3",
              voice: "gemini-3.8-flash-tts:Orus",
              voice_fx: null,
              voice_label_ar: "\u0623\u0648\u0631\u0633 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
              voice_label_en: "Orus \xB7 AI voice (Gemini)",
              synthetic: true,
              duration: 9.04,
              text: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0647\u0648\u0646 \u0625\u0633\u0639\u0627\u0641 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A. \u062D\u0627\u062F\u062B \u0633\u064A\u0631\u060C \u0623\u0631\u0628\u0639 \u0645\u0635\u0627\u0628\u064A\u0646: \u0648\u0627\u062D\u062F \u062D\u0627\u0644\u062A\u0647 \u062D\u0631\u062C\u0629\u060C \u0627\u062B\u0646\u064A\u0646 \u0645\u062A\u0648\u0633\u0637\u0629\u060C \u0648\u0648\u0627\u062D\u062F \u0628\u0633\u064A\u0637. \u0648\u0627\u0635\u0644\u064A\u0646 \u062E\u0644\u0627\u0644 \u0631\u0628\u0639 \u0633\u0627\u0639\u0629. \u062D\u0648\u0651\u0644.",
              words: [
                {
                  w: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C",
                  t0: 0.25,
                  t1: 0.67
                },
                {
                  w: "\u0647\u0648\u0646",
                  t0: 0.67,
                  t1: 1.05
                },
                {
                  w: "\u0625\u0633\u0639\u0627\u0641",
                  t0: 1.05,
                  t1: 1.33
                },
                {
                  w: "\u0627\u0644\u062F\u0641\u0627\u0639",
                  t0: 1.33,
                  t1: 1.63
                },
                {
                  w: "\u0627\u0644\u0645\u062F\u0646\u064A.",
                  t0: 1.63,
                  t1: 2.03
                },
                {
                  w: "\u062D\u0627\u062F\u062B",
                  t0: 2.03,
                  t1: 2.49
                },
                {
                  w: "\u0633\u064A\u0631\u060C",
                  t0: 2.49,
                  t1: 2.81
                },
                {
                  w: "\u0623\u0631\u0628\u0639",
                  t0: 2.81,
                  t1: 3.27
                },
                {
                  w: "\u0645\u0635\u0627\u0628\u064A\u0646:",
                  t0: 3.27,
                  t1: 3.79
                },
                {
                  w: "\u0648\u0627\u062D\u062F",
                  t0: 3.79,
                  t1: 4.25
                },
                {
                  w: "\u062D\u0627\u0644\u062A\u0647",
                  t0: 4.25,
                  t1: 4.49
                },
                {
                  w: "\u062D\u0631\u062C\u0629\u060C",
                  t0: 4.49,
                  t1: 4.93
                },
                {
                  w: "\u0627\u062B\u0646\u064A\u0646",
                  t0: 4.93,
                  t1: 5.25
                },
                {
                  w: "\u0645\u062A\u0648\u0633\u0637\u0629\u060C",
                  t0: 5.25,
                  t1: 5.93
                },
                {
                  w: "\u0648\u0648\u0627\u062D\u062F",
                  t0: 5.93,
                  t1: 6.39
                },
                {
                  w: "\u0628\u0633\u064A\u0637.",
                  t0: 6.39,
                  t1: 6.79
                },
                {
                  w: "\u0648\u0627\u0635\u0644\u064A\u0646",
                  t0: 6.79,
                  t1: 7.23
                },
                {
                  w: "\u062E\u0644\u0627\u0644",
                  t0: 7.23,
                  t1: 7.47
                },
                {
                  w: "\u0631\u0628\u0639",
                  t0: 7.47,
                  t1: 7.67
                },
                {
                  w: "\u0633\u0627\u0639\u0629.",
                  t0: 7.67,
                  t1: 8.05
                },
                {
                  w: "\u062D\u0648\u0651\u0644.",
                  t0: 8.05,
                  t1: 8.43
                }
              ],
              peaks: [
                0.15,
                0.02,
                0.02,
                0.09,
                0.6,
                0.29,
                0.72,
                0.05,
                0.1,
                0.07,
                0.98,
                0.82,
                0.28,
                0.81,
                0.43,
                0.4,
                0.38,
                0.8,
                0.83,
                0.61,
                0.72,
                0.36,
                0.05,
                0.07,
                0.44,
                0.8,
                0.59,
                0.06,
                0.91,
                0.52,
                0.05,
                0.13,
                0.36,
                0.79,
                0.65,
                0.7,
                0.49,
                0.83,
                0.39,
                0.63,
                0.07,
                0.05,
                0.03,
                0.93,
                0.75,
                0.55,
                0.79,
                0.59,
                0.45,
                0.7,
                0.62,
                0.29,
                0.08,
                0.06,
                0.02,
                0.86,
                0.82,
                0.61,
                0.66,
                0.83,
                0.09,
                0.41,
                0.66,
                0.26,
                0.1,
                0.72,
                0.97,
                0.65,
                0.33,
                0.6,
                0.3,
                0.27,
                0.05,
                0.08,
                0.78,
                0.25,
                0.7,
                0.52,
                0.79,
                1,
                0.82,
                0.59,
                0.14,
                0.92,
                0.43,
                0.13,
                0.03,
                0.4,
                0.82,
                0.81,
                0.18,
                0.02,
                0.12,
                0.19,
                0.02,
                0
              ],
              desk: {
                file: "audio/desk-ar-a.mp3",
                text: "\u0648\u0635\u0644\u060C \u062D\u0648\u0651\u0644.",
                voice: "gemini-3.8-flash-tts:Arlo",
                voice_fx: null,
                voice_label_ar: "\u0622\u0631\u0644\u0648 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
                voice_label_en: "Arlo \xB7 AI voice (Gemini)",
                duration: 1.56
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3.4,
                true_peak_dbtp: -3.4
              }
            },
            en: {
              file: "audio/call-2-en.mp3",
              voice: "en_GB-alan-medium",
              voice_fx: null,
              voice_label_ar: "\u0622\u0644\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
              voice_label_en: "Alan \xB7 synthetic voice",
              synthetic: true,
              duration: 12.01,
              text: "Hospital, Civil Defence ambulance. Road traffic collision, four injured: one critical, two moderate, one minor. Arriving in fifteen minutes. Over.",
              words: [
                {
                  w: "Hospital,",
                  t0: 0.27,
                  t1: 0.93
                },
                {
                  w: "Civil",
                  t0: 1.08,
                  t1: 1.54
                },
                {
                  w: "Defence",
                  t0: 1.54,
                  t1: 2.08
                },
                {
                  w: "ambulance.",
                  t0: 2.08,
                  t1: 2.89
                },
                {
                  w: "Road",
                  t0: 3.22,
                  t1: 3.54
                },
                {
                  w: "traffic",
                  t0: 3.54,
                  t1: 4.01
                },
                {
                  w: "collision,",
                  t0: 4.01,
                  t1: 4.57
                },
                {
                  w: "four",
                  t0: 4.72,
                  t1: 5.05
                },
                {
                  w: "injured:",
                  t0: 5.05,
                  t1: 5.54
                },
                {
                  w: "one",
                  t0: 5.86,
                  t1: 6.11
                },
                {
                  w: "critical,",
                  t0: 6.11,
                  t1: 6.77
                },
                {
                  w: "two",
                  t0: 6.92,
                  t1: 7.17
                },
                {
                  w: "moderate,",
                  t0: 7.17,
                  t1: 7.76
                },
                {
                  w: "one",
                  t0: 7.92,
                  t1: 8.2
                },
                {
                  w: "minor.",
                  t0: 8.2,
                  t1: 8.67
                },
                {
                  w: "Arriving",
                  t0: 9,
                  t1: 9.6
                },
                {
                  w: "in",
                  t0: 9.6,
                  t1: 9.77
                },
                {
                  w: "fifteen",
                  t0: 9.77,
                  t1: 10.37
                },
                {
                  w: "minutes.",
                  t0: 10.37,
                  t1: 10.89
                },
                {
                  w: "Over.",
                  t0: 11.21,
                  t1: 11.61
                }
              ],
              peaks: [
                0.11,
                0.02,
                0.85,
                0.59,
                0.52,
                0.36,
                0.61,
                0.04,
                0.12,
                0.79,
                0.97,
                0.52,
                0.36,
                0.74,
                0.13,
                0.2,
                0.7,
                0.42,
                0.61,
                0.37,
                0.13,
                0.09,
                0.11,
                0.03,
                0.02,
                0.04,
                0.75,
                0.83,
                0.22,
                0.85,
                0.56,
                0.48,
                0.25,
                0.57,
                0.61,
                0.35,
                0.05,
                0.07,
                0.98,
                0.93,
                0.62,
                0.31,
                0.68,
                0.26,
                0.06,
                0.02,
                0.03,
                0.91,
                0.64,
                0.67,
                0.67,
                0.43,
                0.61,
                0.25,
                0.03,
                0.56,
                0.9,
                0.87,
                0.74,
                0.66,
                0.41,
                0.19,
                0.03,
                0.34,
                0.92,
                0.47,
                1,
                0.6,
                0.36,
                0.06,
                0.02,
                0.02,
                0.97,
                0.98,
                0.62,
                0.44,
                0.46,
                0.34,
                0.35,
                0.5,
                0.66,
                0.63,
                0.53,
                0.34,
                0.1,
                0.07,
                0.1,
                0.02,
                0.02,
                0.61,
                0.94,
                0.45,
                0.31,
                0.18,
                0.09,
                0
              ],
              desk: {
                file: "audio/desk-en-a.mp3",
                text: "Copy, over.",
                voice: "en_US-ryan-high",
                voice_fx: null,
                voice_label_ar: "\u0631\u0627\u064A\u0627\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
                voice_label_en: "Ryan \xB7 synthetic voice",
                duration: 1.57
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3.3,
                true_peak_dbtp: -3.3
              }
            }
          },
          {
            n: 3,
            cause: "COLLAPSE",
            red: 3,
            yellow: 4,
            green: 2,
            eta_min: 45,
            stage: false,
            ar: {
              file: "audio/call-3-ar.mp3",
              voice: "gemini-3.8-flash-tts:Orus",
              voice_fx: null,
              voice_label_ar: "\u0623\u0648\u0631\u0633 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
              voice_label_en: "Orus \xB7 AI voice (Gemini)",
              synthetic: true,
              duration: 10.5,
              text: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0647\u0648\u0646 \u0641\u0631\u0642 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A. \u0627\u0646\u0647\u064A\u0627\u0631 \u0645\u0628\u0646\u0649\u060C \u062A\u0633\u0639 \u0645\u0635\u0627\u0628\u064A\u0646: \u062B\u0644\u0627\u062B\u0629 \u062D\u0627\u0644\u062A\u0647\u0645 \u062D\u0631\u062C\u0629\u060C \u0623\u0631\u0628\u0639\u0629 \u0645\u062A\u0648\u0633\u0637\u0629\u060C \u0648\u0627\u062B\u0646\u064A\u0646 \u0628\u0633\u064A\u0637. \u0648\u0627\u0635\u0644\u064A\u0646 \u062E\u0644\u0627\u0644 \u062B\u0644\u0627\u062B \u0623\u0631\u0628\u0627\u0639 \u0627\u0644\u0633\u0627\u0639\u0629. \u062D\u0648\u0651\u0644.",
              words: [
                {
                  w: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C",
                  t0: 0.25,
                  t1: 1.45
                },
                {
                  w: "\u0647\u0648\u0646",
                  t0: 1.45,
                  t1: 1.89
                },
                {
                  w: "\u0641\u0631\u0642",
                  t0: 1.89,
                  t1: 2.21
                },
                {
                  w: "\u0627\u0644\u062F\u0641\u0627\u0639",
                  t0: 2.21,
                  t1: 2.49
                },
                {
                  w: "\u0627\u0644\u0645\u062F\u0646\u064A.",
                  t0: 2.49,
                  t1: 2.85
                },
                {
                  w: "\u0627\u0646\u0647\u064A\u0627\u0631",
                  t0: 2.85,
                  t1: 3.45
                },
                {
                  w: "\u0645\u0628\u0646\u0649\u060C",
                  t0: 3.45,
                  t1: 3.73
                },
                {
                  w: "\u062A\u0633\u0639",
                  t0: 3.73,
                  t1: 4.17
                },
                {
                  w: "\u0645\u0635\u0627\u0628\u064A\u0646:",
                  t0: 4.17,
                  t1: 4.59
                },
                {
                  w: "\u062B\u0644\u0627\u062B\u0629",
                  t0: 4.59,
                  t1: 5.13
                },
                {
                  w: "\u062D\u0627\u0644\u062A\u0647\u0645",
                  t0: 5.13,
                  t1: 5.49
                },
                {
                  w: "\u062D\u0631\u062C\u0629\u060C",
                  t0: 5.49,
                  t1: 5.83
                },
                {
                  w: "\u0623\u0631\u0628\u0639\u0629",
                  t0: 5.83,
                  t1: 6.37
                },
                {
                  w: "\u0645\u062A\u0648\u0633\u0637\u0629\u060C",
                  t0: 6.37,
                  t1: 7.01
                },
                {
                  w: "\u0648\u0627\u062B\u0646\u064A\u0646",
                  t0: 7.01,
                  t1: 7.45
                },
                {
                  w: "\u0628\u0633\u064A\u0637.",
                  t0: 7.45,
                  t1: 7.77
                },
                {
                  w: "\u0648\u0627\u0635\u0644\u064A\u0646",
                  t0: 7.77,
                  t1: 8.31
                },
                {
                  w: "\u062E\u0644\u0627\u0644",
                  t0: 8.31,
                  t1: 8.59
                },
                {
                  w: "\u062B\u0644\u0627\u062B",
                  t0: 8.59,
                  t1: 8.87
                },
                {
                  w: "\u0623\u0631\u0628\u0627\u0639",
                  t0: 8.87,
                  t1: 9.07
                },
                {
                  w: "\u0627\u0644\u0633\u0627\u0639\u0629.",
                  t0: 9.07,
                  t1: 9.45
                },
                {
                  w: "\u062D\u0648\u0651\u0644.",
                  t0: 9.45,
                  t1: 9.87
                }
              ],
              peaks: [
                0.1,
                0.02,
                0.03,
                0.02,
                0.02,
                0.02,
                0.02,
                0.02,
                0.02,
                0.02,
                0.08,
                0.53,
                0.33,
                0.54,
                0.07,
                0.11,
                0.58,
                0.87,
                0.24,
                0.77,
                0.49,
                0.48,
                0.73,
                0.67,
                0.63,
                0.48,
                0.11,
                0.09,
                0.06,
                0.61,
                0.85,
                0.94,
                0.68,
                0.43,
                0.49,
                0.04,
                0.04,
                0.35,
                0.8,
                0.59,
                0.77,
                0.67,
                0.57,
                0.03,
                0.03,
                0.62,
                1,
                0.25,
                0.66,
                0.4,
                0.61,
                0.67,
                0.57,
                0.29,
                0.04,
                0.1,
                0.56,
                0.5,
                0.88,
                0.52,
                0.81,
                0.63,
                0.34,
                0.73,
                0.26,
                0.05,
                0.55,
                0.59,
                0.87,
                0.57,
                0.6,
                0.19,
                0.04,
                0.09,
                0.79,
                0.56,
                0.69,
                0.73,
                0.97,
                0.28,
                0.76,
                0.48,
                0.76,
                0.77,
                0.11,
                0.79,
                0.55,
                0.03,
                0.35,
                0.87,
                0.82,
                0.06,
                0.02,
                0.21,
                0.04,
                0
              ],
              desk: {
                file: "audio/desk-ar-b.mp3",
                text: "\u0648\u0635\u0644\u060C \u062D\u0648\u0651\u0644.",
                voice: "gemini-3.8-flash-tts:Arlo",
                voice_fx: null,
                voice_label_ar: "\u0622\u0631\u0644\u0648 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
                voice_label_en: "Arlo \xB7 AI voice (Gemini)",
                duration: 1.72
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3,
                true_peak_dbtp: -3
              }
            },
            en: {
              file: "audio/call-3-en.mp3",
              voice: "en_US-ryan-high",
              voice_fx: null,
              voice_label_ar: "\u0631\u0627\u064A\u0627\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
              voice_label_en: "Ryan \xB7 synthetic voice",
              synthetic: true,
              duration: 10.45,
              text: "Hospital, Civil Defence. Building collapse, nine injured: three critical, four moderate, two minor. Arriving in forty-five minutes. Over.",
              words: [
                {
                  w: "Hospital,",
                  t0: 0.25,
                  t1: 0.86
                },
                {
                  w: "Civil",
                  t0: 1.01,
                  t1: 1.42
                },
                {
                  w: "Defence.",
                  t0: 1.42,
                  t1: 1.9
                },
                {
                  w: "Building",
                  t0: 2.21,
                  t1: 2.75
                },
                {
                  w: "collapse,",
                  t0: 2.75,
                  t1: 3.29
                },
                {
                  w: "nine",
                  t0: 3.44,
                  t1: 3.74
                },
                {
                  w: "injured:",
                  t0: 3.74,
                  t1: 4.18
                },
                {
                  w: "three",
                  t0: 4.49,
                  t1: 4.78
                },
                {
                  w: "critical,",
                  t0: 4.78,
                  t1: 5.36
                },
                {
                  w: "four",
                  t0: 5.53,
                  t1: 5.81
                },
                {
                  w: "moderate,",
                  t0: 5.81,
                  t1: 6.39
                },
                {
                  w: "two",
                  t0: 6.54,
                  t1: 6.78
                },
                {
                  w: "minor.",
                  t0: 6.78,
                  t1: 7.17
                },
                {
                  w: "Arriving",
                  t0: 7.48,
                  t1: 8.01
                },
                {
                  w: "in",
                  t0: 8.01,
                  t1: 8.16
                },
                {
                  w: "forty-five",
                  t0: 8.16,
                  t1: 8.9
                },
                {
                  w: "minutes.",
                  t0: 8.9,
                  t1: 9.35
                },
                {
                  w: "Over.",
                  t0: 9.66,
                  t1: 10.05
                }
              ],
              peaks: [
                0.11,
                0.02,
                0.25,
                0.8,
                0.37,
                0.49,
                0.79,
                0.32,
                0.02,
                0.06,
                0.67,
                0.6,
                0.52,
                0.56,
                0.58,
                0.04,
                0.04,
                0.03,
                0.02,
                0.02,
                0.61,
                1,
                0.65,
                0.39,
                0.48,
                0.74,
                0.79,
                0.15,
                0.08,
                0.05,
                0.02,
                0.11,
                0.72,
                0.67,
                0.6,
                0.45,
                0.56,
                0.3,
                0.03,
                0.02,
                0.02,
                0.05,
                0.69,
                0.58,
                0.36,
                0.76,
                0.43,
                0.53,
                0.29,
                0.02,
                0.02,
                0.67,
                0.9,
                0.68,
                0.74,
                0.72,
                0.77,
                0.4,
                0.03,
                0.02,
                0.27,
                0.79,
                0.71,
                0.74,
                0.46,
                0.19,
                0.02,
                0.02,
                0.28,
                0.62,
                0.91,
                0.83,
                0.63,
                0.36,
                0.37,
                0.12,
                0.8,
                0.71,
                0.28,
                0.89,
                0.46,
                0.4,
                0.49,
                0.28,
                0.05,
                0.05,
                0.02,
                0.02,
                0.05,
                0.86,
                0.69,
                0.54,
                0.05,
                0.2,
                0.04,
                0
              ],
              desk: {
                file: "audio/desk-en-b.mp3",
                text: "Copy, over.",
                voice: "en_GB-alan-medium",
                voice_fx: null,
                voice_label_ar: "\u0622\u0644\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
                voice_label_en: "Alan \xB7 synthetic voice",
                duration: 1.64
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3.3,
                true_peak_dbtp: -3.3
              }
            }
          },
          {
            n: 4,
            cause: "HAZMAT",
            red: 0,
            yellow: 1,
            green: 2,
            eta_min: 60,
            stage: false,
            ar: {
              file: "audio/call-4-ar.mp3",
              voice: "gemini-3.8-flash-tts:Orus",
              voice_fx: null,
              voice_label_ar: "\u0623\u0648\u0631\u0633 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
              voice_label_en: "Orus \xB7 AI voice (Gemini)",
              synthetic: true,
              duration: 9.66,
              text: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C \u0647\u0648\u0646 \u0625\u0633\u0639\u0627\u0641 \u0627\u0644\u062F\u0641\u0627\u0639 \u0627\u0644\u0645\u062F\u0646\u064A. \u062A\u0633\u0631\u0651\u0628 \u063A\u0627\u0632 \u0628\u0645\u0635\u0646\u0639\u060C \u062B\u0644\u0627\u062B \u0645\u0635\u0627\u0628\u064A\u0646: \u0648\u0644\u0627 \u062D\u0627\u0644\u0629 \u062D\u0631\u062C\u0629\u060C \u0648\u0627\u062D\u062F \u0645\u062A\u0648\u0633\u0637\u060C \u0648\u0627\u062B\u0646\u064A\u0646 \u0628\u0633\u064A\u0637. \u0648\u0627\u0635\u0644\u064A\u0646 \u062E\u0644\u0627\u0644 \u0633\u0627\u0639\u0629. \u062D\u0648\u0651\u0644.",
              words: [
                {
                  w: "\u0645\u0633\u062A\u0634\u0641\u0649\u060C",
                  t0: 0.25,
                  t1: 1.19
                },
                {
                  w: "\u0647\u0648\u0646",
                  t0: 1.19,
                  t1: 1.55
                },
                {
                  w: "\u0625\u0633\u0639\u0627\u0641",
                  t0: 1.55,
                  t1: 1.83
                },
                {
                  w: "\u0627\u0644\u062F\u0641\u0627\u0639",
                  t0: 1.83,
                  t1: 2.15
                },
                {
                  w: "\u0627\u0644\u0645\u062F\u0646\u064A.",
                  t0: 2.15,
                  t1: 2.51
                },
                {
                  w: "\u062A\u0633\u0631\u0651\u0628",
                  t0: 2.51,
                  t1: 3.01
                },
                {
                  w: "\u063A\u0627\u0632",
                  t0: 3.01,
                  t1: 3.27
                },
                {
                  w: "\u0628\u0645\u0635\u0646\u0639\u060C",
                  t0: 3.27,
                  t1: 3.65
                },
                {
                  w: "\u062B\u0644\u0627\u062B",
                  t0: 3.65,
                  t1: 4.13
                },
                {
                  w: "\u0645\u0635\u0627\u0628\u064A\u0646:",
                  t0: 4.13,
                  t1: 4.57
                },
                {
                  w: "\u0648\u0644\u0627",
                  t0: 4.57,
                  t1: 4.99
                },
                {
                  w: "\u062D\u0627\u0644\u0629",
                  t0: 4.99,
                  t1: 5.31
                },
                {
                  w: "\u062D\u0631\u062C\u0629\u060C",
                  t0: 5.31,
                  t1: 5.69
                },
                {
                  w: "\u0648\u0627\u062D\u062F",
                  t0: 5.69,
                  t1: 6.19
                },
                {
                  w: "\u0645\u062A\u0648\u0633\u0637\u060C",
                  t0: 6.19,
                  t1: 6.77
                },
                {
                  w: "\u0648\u0627\u062B\u0646\u064A\u0646",
                  t0: 6.77,
                  t1: 7.21
                },
                {
                  w: "\u0628\u0633\u064A\u0637.",
                  t0: 7.21,
                  t1: 7.59
                },
                {
                  w: "\u0648\u0627\u0635\u0644\u064A\u0646",
                  t0: 7.59,
                  t1: 8.05
                },
                {
                  w: "\u062E\u0644\u0627\u0644",
                  t0: 8.05,
                  t1: 8.31
                },
                {
                  w: "\u0633\u0627\u0639\u0629.",
                  t0: 8.31,
                  t1: 8.63
                },
                {
                  w: "\u062D\u0648\u0651\u0644.",
                  t0: 8.63,
                  t1: 9.03
                }
              ],
              peaks: [
                0.1,
                0.02,
                0.02,
                0.02,
                0.02,
                0.02,
                0.02,
                0.02,
                0.11,
                0.6,
                0.22,
                0.59,
                0.04,
                0.07,
                0.54,
                0.84,
                0.41,
                0.68,
                0.37,
                0.25,
                0.45,
                0.7,
                0.8,
                0.51,
                0.57,
                0.09,
                0.03,
                0.53,
                0.39,
                0.7,
                0.61,
                0.58,
                0.56,
                0.23,
                0.61,
                0.41,
                0.49,
                0.08,
                0.05,
                0.4,
                0.86,
                0.16,
                0.53,
                0.75,
                0.43,
                0.59,
                0.05,
                0.07,
                0.26,
                0.95,
                0.7,
                0.7,
                0.7,
                0.57,
                0.7,
                0.33,
                0.35,
                0.03,
                0.06,
                0.47,
                0.78,
                0.54,
                0.56,
                0.56,
                0.9,
                0.17,
                0.57,
                0.04,
                0.06,
                0.6,
                0.3,
                1,
                0.73,
                0.39,
                0.41,
                0.04,
                0.07,
                0.25,
                0.8,
                0.41,
                0.66,
                0.51,
                0.78,
                0.18,
                0.8,
                0.5,
                0.24,
                0.13,
                0.69,
                0.69,
                0.48,
                0.02,
                0.02,
                0.2,
                0.03,
                0
              ],
              desk: {
                file: "audio/desk-ar-a.mp3",
                text: "\u0648\u0635\u0644\u060C \u062D\u0648\u0651\u0644.",
                voice: "gemini-3.8-flash-tts:Arlo",
                voice_fx: null,
                voice_label_ar: "\u0622\u0631\u0644\u0648 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F (Gemini)",
                voice_label_en: "Arlo \xB7 AI voice (Gemini)",
                duration: 1.56
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3.2,
                true_peak_dbtp: -3.2
              }
            },
            en: {
              file: "audio/call-4-en.mp3",
              voice: "en_GB-alan-medium",
              voice_fx: null,
              voice_label_ar: "\u0622\u0644\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
              voice_label_en: "Alan \xB7 synthetic voice",
              synthetic: true,
              duration: 11.7,
              text: "Hospital, Civil Defence ambulance. Gas leak at a factory, three injured: no critical, one moderate, two minor. Arriving in one hour. Over.",
              words: [
                {
                  w: "Hospital,",
                  t0: 0.27,
                  t1: 0.93
                },
                {
                  w: "Civil",
                  t0: 1.08,
                  t1: 1.53
                },
                {
                  w: "Defence",
                  t0: 1.53,
                  t1: 2.07
                },
                {
                  w: "ambulance.",
                  t0: 2.07,
                  t1: 2.88
                },
                {
                  w: "Gas",
                  t0: 3.21,
                  t1: 3.48
                },
                {
                  w: "leak",
                  t0: 3.48,
                  t1: 3.84
                },
                {
                  w: "at",
                  t0: 3.84,
                  t1: 4.02
                },
                {
                  w: "a",
                  t0: 4.02,
                  t1: 4.1
                },
                {
                  w: "factory,",
                  t0: 4.1,
                  t1: 4.73
                },
                {
                  w: "three",
                  t0: 4.88,
                  t1: 5.2
                },
                {
                  w: "injured:",
                  t0: 5.2,
                  t1: 5.68
                },
                {
                  w: "no",
                  t0: 6,
                  t1: 6.24
                },
                {
                  w: "critical,",
                  t0: 6.24,
                  t1: 6.85
                },
                {
                  w: "one",
                  t0: 7.02,
                  t1: 7.29
                },
                {
                  w: "moderate,",
                  t0: 7.29,
                  t1: 7.92
                },
                {
                  w: "two",
                  t0: 8.09,
                  t1: 8.35
                },
                {
                  w: "minor.",
                  t0: 8.35,
                  t1: 8.79
                },
                {
                  w: "Arriving",
                  t0: 9.11,
                  t1: 9.79
                },
                {
                  w: "in",
                  t0: 9.79,
                  t1: 9.98
                },
                {
                  w: "one",
                  t0: 9.98,
                  t1: 10.27
                },
                {
                  w: "hour.",
                  t0: 10.27,
                  t1: 10.56
                },
                {
                  w: "Over.",
                  t0: 10.89,
                  t1: 11.29
                }
              ],
              peaks: [
                0.1,
                0.02,
                0.8,
                0.56,
                0.35,
                0.39,
                0.56,
                0.2,
                0.06,
                0.79,
                0.76,
                0.43,
                0.45,
                0.66,
                0.4,
                0.16,
                0.51,
                0.62,
                0.43,
                0.45,
                0.36,
                0.05,
                0.11,
                0.07,
                0.02,
                0.02,
                0.67,
                0.61,
                0.17,
                0.56,
                0.22,
                0.43,
                0.38,
                0.39,
                0.66,
                0.3,
                0.3,
                0.54,
                0.19,
                0.02,
                0.57,
                1,
                0.4,
                0.41,
                0.47,
                0.34,
                0.17,
                0.02,
                0.02,
                0.67,
                0.89,
                0.38,
                0.81,
                0.59,
                0.38,
                0.45,
                0.08,
                0.07,
                0.88,
                0.56,
                0.66,
                0.54,
                0.62,
                0.15,
                0.16,
                0.02,
                0.44,
                0.96,
                0.77,
                0.89,
                0.46,
                0.4,
                0.03,
                0.02,
                0.23,
                0.78,
                0.91,
                0.5,
                0.63,
                0.29,
                0.44,
                0.58,
                0.68,
                0.68,
                0.65,
                0.41,
                0.19,
                0.02,
                0.02,
                0.74,
                0.65,
                0.53,
                0.25,
                0.17,
                0.07,
                0
              ],
              desk: {
                file: "audio/desk-en-a.mp3",
                text: "Copy, over.",
                voice: "en_US-ryan-high",
                voice_fx: null,
                voice_label_ar: "\u0631\u0627\u064A\u0627\u0646 \xB7 \u0635\u0648\u062A \u0645\u0648\u0644\u0651\u062F",
                voice_label_en: "Ryan \xB7 synthetic voice",
                duration: 1.57
              },
              measure: {
                lufs: -16,
                peak_dbfs: -3,
                true_peak_dbtp: -3
              }
            }
          }
        ]
      };
    }
  });

  // src/server/api.js
  var require_api = __commonJS({
    "src/server/api.js"(exports, module) {
      "use strict";
      init_globals();
      var fs = require_fs();
      var path = require_path_browserify();
      var ems = require_ems();
      var hakeem = require_hakeem();
      var { createSessions, HOSPITAL } = require_session();
      var { byteRange } = require_range();
      var scope = require_scope();
      var platform = require_health();
      var audit = require_audit();
      var emsParser = require_parser();
      var EMS_CALLS = require_calls2().calls;
      var FEED_CUT = "\u062E\u0637 \u062D\u0643\u064A\u0645 \u0645\u0642\u0637\u0648\u0639\u060C \u0641\u0644\u0627 \u064A\u0642\u0628\u0644 \u062A\u0628\u064A\u0627\u0646 \u062A\u0646\u0628\u064A\u0647\u0627\u062A \u062C\u062F\u064A\u062F\u0629 \u062D\u062A\u0649 \u064A\u0639\u0648\u062F.";
      var BAD_REQUEST = "\u0627\u0644\u0637\u0644\u0628 \u063A\u064A\u0631 \u0645\u0641\u0647\u0648\u0645.";
      var MAX_BODY = 4096;
      var PING_MS = 15e3;
      var CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; font-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";
      var TYPES = {
        ".html": "text/html; charset=utf-8",
        ".js": "text/javascript; charset=utf-8",
        ".css": "text/css; charset=utf-8",
        ".png": "image/png",
        ".jpg": "image/jpeg",
        ".webp": "image/webp",
        ".svg": "image/svg+xml",
        ".json": "application/json; charset=utf-8",
        ".ico": "image/x-icon",
        ".woff2": "font/woff2",
        ".mp3": "audio/mpeg",
        ".mp4": "video/mp4",
        ".webm": "video/webm",
        // fix plan §1.7: the last check's report (console/test-report.txt, written by tools/checkpoint.js)
        ".txt": "text/plain; charset=utf-8"
      };
      var ROUTES = {
        "/state": "GET",
        "/log": "GET",
        "/events": "GET",
        "/prealert": "POST",
        "/reconcile": "POST",
        "/feed/disconnect": "POST",
        "/feed/reconnect": "POST",
        "/reset": "POST",
        "/requests": "POST",
        "/requests/decide": "POST",
        "/census": "POST",
        "/orlist": "POST",
        "/orlist/reconcile": "POST",
        "/transfers/decide": "POST",
        // night build §4.2 and §5.9
        "/whatif": "POST",
        "/alerts/ack": "POST",
        "/settings/planning": "POST",
        "/settings/units": "POST",
        // night build §3.2 and §8: the session (role and language)
        "/session": "GET",
        "/session/signin": "POST",
        "/session/signout": "POST",
        "/session/lang": "POST",
        "/session/role": "POST",
        // fix plan §2.1: users & roles (this session's copy only)
        "/users/role": "POST",
        "/users/active": "POST",
        // night build §5.5 and §7.3: the Civil Defence side reads its radio call (counts and word positions out, never words)
        "/ems/parse": "POST",
        // art direction swap §7: approve or decline a decision card (logged; applied through the same action)
        "/decisions": "POST"
      };
      var has = (o, k) => Object.prototype.hasOwnProperty.call(o, k);
      Object.assign(ROUTES, {
        "/requests/assign": "POST",
        "/requests/confirm": "POST",
        "/requests/start": "POST",
        "/requests/cancel": "POST",
        "/transfers/advance": "POST",
        "/orlist/correct": "POST",
        "/prealert/cancel": "POST",
        "/prealert/update": "POST",
        "/settings/units/preview": "POST"
      });
      function createApi({ state, feed, consoleDir, mllpPort, receiverMax, log, cloud = false, testFullState = false }) {
        const clients = /* @__PURE__ */ new Set();
        const sessions = createSessions({ cloud });
        const sessionView = (s) => sessions.view(s, { cloud, mllp: cloud ? null : "127.0.0.1:" + mllpPort() });
        let pingTimer = null;
        const engineSeen = {};
        function stateFor(ses) {
          const snap = state.snapshot();
          const role = ses.role;
          const want = (k) => role ? scope.wants(role, k) : testFullState;
          const extra = {};
          if (want("users")) extra.users = sessions.users(ses);
          if (want("audit")) extra.audit = audit.entries(log.tail(200), role === "admin" ? HOSPITAL.id : null, HOSPITAL.id, { platform: role === "super" });
          if (role === "super" && want("log_recent") && Array.isArray(snap.log_recent)) extra.log_recent = snap.log_recent.map(audit.platformView);
          if (want("health")) extra.health = platform.health(snap, { consoleDir, seen: engineSeen });
          if (want("hospitals")) extra.hospitals = platform.hospitals(snap);
          if (!role) return testFullState ? scope.full(snap, extra) : scope.frame(snap, null);
          return scope.scope(snap, role, extra);
        }
        function setCommonHeaders(res) {
          res.setHeader("X-Tebyan-Mode", "SIMULATION");
          res.setHeader("Cache-Control", "no-store");
          res.setHeader("X-Content-Type-Options", "nosniff");
          res.setHeader("Content-Security-Policy", CSP);
        }
        function sendJson(res, status, obj) {
          const body = import_buffer.Buffer.from(JSON.stringify(obj), "utf8");
          res.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Content-Length": body.length });
          res.end(body);
        }
        const fail = (res, status, reason_ar, reason_en) => sendJson(res, status, reason_en ? { reason_ar, reason_en } : { reason_ar });
        function readBody(req) {
          return new Promise((resolve) => {
            const chunks = [];
            let size = 0, tooBig = false;
            req.on("data", (c) => {
              size += c.length;
              if (size > MAX_BODY) {
                tooBig = true;
                return;
              }
              chunks.push(c);
            });
            req.on("error", () => resolve({ bad: true, obj: {} }));
            req.on("end", () => {
              if (tooBig) return resolve({ bad: true, obj: {} });
              const text = import_buffer.Buffer.concat(chunks).toString("utf8");
              if (!text.trim()) return resolve({ bad: false, obj: {} });
              let v;
              try {
                v = JSON.parse(text);
              } catch (e) {
                return resolve({ bad: true, obj: {} });
              }
              if (!v || typeof v !== "object" || Array.isArray(v)) return resolve({ bad: true, obj: {} });
              resolve({ bad: false, obj: v });
            });
          });
        }
        function unknownField(obj, allowed) {
          return Object.keys(obj).some((k) => !allowed.includes(k));
        }
        function sseSend(client, version) {
          try {
            client.write('event: state\ndata: {"version":' + version + "}\n\n");
          } catch (e) {
            clients.delete(client);
          }
        }
        function broadcast(version) {
          for (const c of clients) sseSend(c, version);
        }
        function closeClients() {
          if (pingTimer) {
            clearInterval(pingTimer);
            pingTimer = null;
          }
          for (const c of clients) {
            try {
              c.end();
            } catch (e) {
            }
          }
          clients.clear();
        }
        function serveStatic(req, res, rawPath) {
          let rel;
          try {
            rel = decodeURIComponent(rawPath);
          } catch (e) {
            return fail(res, 404, "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
          }
          if (rel === "/") rel = "/index.html";
          if (rel.includes("\0") || rel.includes("\\") || rel.split("/").some((s) => s === ".." || s === ".")) return fail(res, 404, "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
          const root = path.resolve(consoleDir);
          const file = path.resolve(root, "." + rel);
          if (file !== root && !file.startsWith(root + path.sep)) return fail(res, 404, "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
          const type = TYPES[path.extname(file).toLowerCase()];
          let st = null;
          try {
            st = fs.statSync(file);
          } catch (e) {
            st = null;
          }
          if (!type || !st || !st.isFile()) {
            return fail(res, 404, rawPath === "/" ? "\u0627\u0644\u0648\u0627\u062C\u0647\u0629 \u0644\u0645 \u062A\u064F\u0628\u0646\u064E \u0628\u0639\u062F." : "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
          }
          const data = fs.readFileSync(file);
          res.writeHead(200, { "Content-Type": type, "Content-Length": data.length });
          res.end(data);
        }
        function serveVideo(req, res) {
          const file = path.join(path.resolve(consoleDir), "media", "tebyan-film-ar.mp4");
          let st = null;
          try {
            st = fs.statSync(file);
          } catch (e) {
            return fail(res, 404, "\u0627\u0644\u0641\u064A\u0644\u0645 \u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F \u0628\u0639\u062F.", "The film is not here yet.");
          }
          const head = req.method === "HEAD";
          const r = byteRange(req.headers.range, st.size);
          if (r === false) {
            res.writeHead(416, { "Content-Range": "bytes */" + st.size });
            return res.end();
          }
          if (r) {
            res.writeHead(206, { "Content-Type": "video/mp4", "Content-Length": r.end - r.start + 1, "Content-Range": "bytes " + r.start + "-" + r.end + "/" + st.size, "Accept-Ranges": "bytes" });
            return res.end(head ? void 0 : readRange(file, r.start, r.end));
          }
          res.writeHead(200, { "Content-Type": "video/mp4", "Content-Length": st.size, "Accept-Ranges": "bytes" });
          return res.end(head ? void 0 : fs.readFileSync(file));
        }
        function readRange(file, start, end) {
          const fd = fs.openSync(file, "r");
          try {
            const b = import_buffer.Buffer.alloc(end - start + 1);
            fs.readSync(fd, b, 0, b.length, start);
            return b;
          } finally {
            fs.closeSync(fd);
          }
        }
        async function handle(req, res) {
          const rawPath = (req.url || "/").split("?")[0];
          const allowedMethod = ROUTES[rawPath];
          if ((req.method === "GET" || req.method === "HEAD") && rawPath === "/video") return serveVideo(req, res);
          if (!allowedMethod) {
            if (req.method === "GET") return serveStatic(req, res, rawPath);
            req.resume();
            if (sessions.guarded(req.method, rawPath)) {
              const g = sessions.can(sessions.get(req, res), req.method, rawPath);
              if (!g.ok) return sendJson(res, 403, { reason: g.reason, reason_ar: g.reason_ar, reason_en: g.reason_en });
            }
            return fail(res, 404, "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
          }
          if (req.method !== allowedMethod) {
            req.resume();
            return fail(res, 405, "\u0627\u0644\u0637\u0631\u064A\u0642\u0629 \u063A\u064A\u0631 \u0645\u0633\u0645\u0648\u062D\u0629.");
          }
          const ses = sessions.get(req, res);
          req.tebyanRole = ses.role;
          if (rawPath === "/session") return sendJson(res, 200, sessionView(ses));
          const gate = sessions.can(ses, req.method, rawPath);
          if (!gate.ok) {
            req.resume();
            return sendJson(res, 403, { reason: gate.reason, reason_ar: gate.reason_ar, reason_en: gate.reason_en });
          }
          if (rawPath === "/state") return sendJson(res, 200, stateFor(ses));
          if (rawPath === "/log") return sendJson(res, 200, log.tail(50));
          if (rawPath === "/events") {
            res.writeHead(200, { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-cache", Connection: "keep-alive" });
            clients.add(res);
            req.on("close", () => clients.delete(res));
            sseSend(res, state.version);
            if (!pingTimer) {
              pingTimer = setInterval(() => {
                for (const c of clients) {
                  try {
                    c.write(": ping\n\n");
                  } catch (e) {
                    clients.delete(c);
                  }
                }
              }, PING_MS);
              if (pingTimer.unref) pingTimer.unref();
            }
            return void 0;
          }
          const body = await readBody(req);
          if (rawPath === "/decisions") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT, "The Hakeem feed is cut.");
            if (body.bad) return fail(res, 400, BAD_REQUEST, "The request could not be read.");
            const b = body.obj;
            if (unknownField(b, ["card", "option", "decision"])) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: card\u060C option\u060C decision.", "Unknown field. Accepted: card, option, decision.");
            const RULE = { tonight: "POST /requests", nursing: "POST /requests/decide", network: "POST /transfers/decide" };
            const gate2 = sessions.can(ses, ...String(RULE[b.card] || "POST /requests").split(" "));
            if (!gate2.ok) return sendJson(res, 403, { reason: gate2.reason, reason_ar: gate2.reason_ar, reason_en: gate2.reason_en });
            try {
              return sendJson(res, 200, state.decideCard(b, req.tebyanRole || null));
            } catch (e) {
              if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar, e.reason_en);
              throw e;
            }
          }
          if (rawPath === "/ems/parse") {
            if (body.bad) return fail(res, 400, BAD_REQUEST, "The request could not be read.");
            const b = body.obj;
            if (unknownField(b, ["call", "lang"])) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: call\u060C lang.", "Unknown field. Accepted: call, lang.");
            const c = EMS_CALLS.find((x) => x.n === b.call);
            if (!c || !["ar", "en"].includes(b.lang)) return fail(res, 400, "\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u062F\u0627\u0621 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645 \u0623\u0648 \u0627\u0644\u0644\u063A\u0629.", "There is no call with this number or language.");
            const r = emsParser.parse(c[b.lang].text, b.lang);
            if (!r.ok) return sendJson(res, 422, { ok: false, reason: ses.lang === "en" ? r.reason_en : r.reason_ar, reason_ar: r.reason_ar, reason_en: r.reason_en });
            return sendJson(res, 200, { ok: true, counts: r.counts, total: r.total, spans: r.spans });
          }
          if (rawPath.startsWith("/session/")) {
            if (body.bad) return fail(res, 400, BAD_REQUEST, "The request could not be read.");
            const b = body.obj;
            if (rawPath === "/session/signout") {
              sessions.signout(ses);
              return sendJson(res, 200, sessionView(ses));
            }
            if (rawPath === "/session/lang") {
              if (unknownField(b, ["lang"]) || !sessions.setLang(ses, b.lang)) return fail(res, 400, "\u0627\u0644\u0644\u063A\u0629 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641\u0629.", "Unknown language.");
              return sendJson(res, 200, sessionView(ses));
            }
            if (unknownField(b, ["role"])) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: role.", "Unknown field. Accepted: role.");
            if (rawPath === "/session/role" && !ses.role) return sendJson(res, 403, sessions.reason(ses, "rbac.signin"));
            if (!sessions.signin(ses, b.role)) return fail(res, 400, "\u0627\u0644\u062F\u0648\u0631 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641.", "Unknown role.");
            return sendJson(res, 200, sessionView(ses));
          }
          if (rawPath === "/users/role" || rawPath === "/users/active") {
            if (body.bad) return fail(res, 400, BAD_REQUEST, "The request could not be read.");
            const b = body.obj, fields = rawPath === "/users/role" ? ["user_id", "role"] : ["user_id", "active"];
            if (unknownField(b, fields)) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: " + fields.join("\u060C ") + ".", "Unknown field. Accepted: " + fields.join(", ") + ".");
            if (fields.some((k) => !has(b, k))) return fail(res, 400, "\u062D\u0642\u0644 \u0646\u0627\u0642\u0635 \u0641\u064A \u0627\u0644\u0637\u0644\u0628.", "A field is missing.");
            try {
              if (rawPath === "/users/role") {
                const r2 = sessions.setUserRole(ses, b.user_id, b.role);
                if (r2.from !== r2.user.role) log.append("user_role", { user_id: r2.user.id, from: r2.from, to: r2.user.role });
                return sendJson(res, 200, { user: r2.user, users: sessions.users(ses) });
              }
              const before = sessions.users(ses).find((u) => u.id === b.user_id);
              const r = sessions.setUserActive(ses, b.user_id, b.active);
              if (before && before.status !== r.user.status) log.append("user_active", { user_id: r.user.id, active: r.user.status === "active" });
              return sendJson(res, 200, { user: r.user, users: sessions.users(ses) });
            } catch (e) {
              if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar, e.reason_en);
              throw e;
            }
          }
          if (rawPath === "/prealert") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (body.bad) return fail(res, 400, BAD_REQUEST);
            const b = body.obj, fields = ["red", "yellow", "green", "cause", "eta_min"];
            if (unknownField(b, fields)) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: red\u060C yellow\u060C green\u060C cause\u060C eta_min.");
            if (fields.some((k) => !Object.prototype.hasOwnProperty.call(b, k))) return fail(res, 400, "\u062D\u0642\u0644 \u0646\u0627\u0642\u0635 \u0641\u064A \u0627\u0644\u0637\u0644\u0628.");
            const call = { red: b.red, yellow: b.yellow, green: b.green, cause: b.cause, etaMin: b.eta_min };
            const v = ems.validateCall(Object.assign({ signalId: "S001" }, call));
            if (!v.ok) return fail(res, 400, v.reason_ar);
            const signalId = state.nextSignalId(receiverMax("S"));
            let result;
            try {
              result = await ems.sendPrealert(Object.assign({ signalId }, call), { port: mllpPort() });
            } catch (e) {
              if (e && e.code === "ECONNREFUSED") return fail(res, 503, FEED_CUT);
              throw e;
            }
            const aa = result.acks.filter((a) => a.code === "AA").length;
            log.append("prealert", {
              signal_id: signalId,
              counts: { red: b.red, yellow: b.yellow, green: b.green },
              cause: b.cause,
              eta_min: b.eta_min,
              acks_aa: aa,
              acks_ar: result.acks.length - aa
            });
            return sendJson(res, 200, { signal_id: result.signal_id, acks: result.acks });
          }
          if (rawPath === "/reconcile") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (body.bad) return fail(res, 400, BAD_REQUEST);
            const b = body.obj;
            if (unknownField(b, ["signal_id", "arrived"])) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: signal_id\u060C arrived.");
            if (!("signal_id" in b) || !("arrived" in b)) return fail(res, 400, "\u062D\u0642\u0644 \u0646\u0627\u0642\u0635 \u0641\u064A \u0627\u0644\u0637\u0644\u0628.");
            try {
              return sendJson(res, 200, { ledger: state.reconcile(typeof b.signal_id === "string" ? b.signal_id : null, b.arrived) });
            } catch (e) {
              if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar);
              throw e;
            }
          }
          if (rawPath === "/requests" || rawPath === "/requests/decide") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (body.bad) return fail(res, 400, BAD_REQUEST);
            const b = body.obj, decide = rawPath === "/requests/decide";
            const fields = decide ? ["request_id", "decision"] : ["shift_key", "extra"];
            if (unknownField(b, fields)) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: " + fields.join("\u060C ") + ".");
            if (fields.some((k) => !Object.prototype.hasOwnProperty.call(b, k))) return fail(res, 400, "\u062D\u0642\u0644 \u0646\u0627\u0642\u0635 \u0641\u064A \u0627\u0644\u0637\u0644\u0628.");
            try {
              if (decide) {
                if (typeof b.request_id !== "string" || !/^R\d{3,6}$/.test(b.request_id)) return fail(res, 404, "\u0644\u0627 \u064A\u0648\u062C\u062F \u0637\u0644\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.");
                return sendJson(res, 200, { request: state.decideRequest(b.request_id, b.decision, req.tebyanRole || null) });
              }
              if (typeof b.shift_key !== "string" || !/^\d{2}\/\d{2} \d{2}:\d{2}$/.test(b.shift_key)) return fail(res, 400, "\u0644\u0627 \u062A\u0648\u062C\u062F \u0645\u0646\u0627\u0648\u0628\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0648\u0642\u062A.");
              return sendJson(res, 201, { request: state.createRequest(b.shift_key, b.extra, req.tebyanRole || null) });
            } catch (e) {
              if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar, e.reason_en);
              throw e;
            }
          }
          const fieldsOk = (fields) => {
            if (body.bad) {
              fail(res, 400, BAD_REQUEST);
              return false;
            }
            if (unknownField(body.obj, fields)) {
              fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641." + (fields.length ? " \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: " + fields.join("\u060C ") + "." : ""));
              return false;
            }
            if (fields.some((k) => !has(body.obj, k))) {
              fail(res, 400, "\u062D\u0642\u0644 \u0646\u0627\u0642\u0635 \u0641\u064A \u0627\u0644\u0637\u0644\u0628.");
              return false;
            }
            return true;
          };
          const stateCall = (fn) => {
            try {
              return fn();
            } catch (e) {
              if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar, e.reason_en);
              throw e;
            }
          };
          const optionalOk = (fields) => {
            if (body.bad) {
              fail(res, 400, BAD_REQUEST);
              return false;
            }
            if (unknownField(body.obj, fields)) {
              fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641. \u0627\u0644\u062D\u0642\u0648\u0644 \u0627\u0644\u0645\u0642\u0628\u0648\u0644\u0629: " + fields.join("\u060C ") + ".");
              return false;
            }
            return true;
          };
          if (rawPath === "/census") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!fieldsOk(["admit", "discharge"])) return void 0;
            const b = body.obj;
            const v = hakeem.validateCensus({ batchId: "C001", admit: b.admit, discharge: b.discharge });
            if (!v.ok) return fail(res, 400, v.reason_ar);
            try {
              state.checkCensus(b.admit, b.discharge);
            } catch (e) {
              if (e && e.status && e.reason_ar) return fail(res, e.status, e.reason_ar);
              throw e;
            }
            const batchId = state.nextId("C", receiverMax("C"));
            let result;
            try {
              result = await hakeem.sendCensus({ batchId, admit: b.admit, discharge: b.discharge }, { port: mllpPort() });
            } catch (e) {
              if (e && e.code === "ECONNREFUSED") return fail(res, 503, FEED_CUT);
              throw e;
            }
            const aa = result.acks.filter((a) => a.code === "AA").length;
            const applied = state.censusBatch(batchId) || { admitted: 0, discharged: 0 };
            log.append("census", { batch_id: batchId, admitted: applied.admitted, discharged: applied.discharged, acks_aa: aa, acks_ar: result.acks.length - aa });
            return sendJson(res, 200, { batch_id: result.batch_id, acks: result.acks });
          }
          if (rawPath === "/orlist") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!fieldsOk([])) return void 0;
            const listId = state.nextId("L", receiverMax("L"));
            const ops = hakeem.scriptedOps(state.simClock());
            let result;
            try {
              result = await hakeem.sendOrList({ listId, ops }, { port: mllpPort() });
            } catch (e) {
              if (e && e.code === "ECONNREFUSED") return fail(res, 503, FEED_CUT);
              throw e;
            }
            const aa = result.acks.filter((a) => a.code === "AA").length;
            log.append("orlist", { list_id: listId, ops: ops.length, acks_aa: aa, acks_ar: result.acks.length - aa });
            return sendJson(res, 200, { list_id: result.list_id, acks: result.acks });
          }
          if (rawPath === "/orlist/reconcile") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!fieldsOk(["list_id", "cancelled"])) return void 0;
            const b = body.obj;
            return stateCall(() => sendJson(res, 200, { or_ledger: state.reconcileOrList(typeof b.list_id === "string" ? b.list_id : null, b.cancelled) }));
          }
          if (rawPath === "/transfers/decide") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!fieldsOk(["transfer_id", "decision"])) return void 0;
            const b = body.obj;
            if (typeof b.transfer_id !== "string" || !/^T\d{3,6}$/.test(b.transfer_id)) return fail(res, 404, "\u0644\u0627 \u064A\u0648\u062C\u062F \u0627\u0642\u062A\u0631\u0627\u062D \u0646\u0642\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.");
            return stateCall(() => sendJson(res, 200, { transfer: state.decideTransfer(b.transfer_id, b.decision, req.tebyanRole || null) }));
          }
          const CUT_EN = "The Hakeem feed is cut.";
          const actor = () => req.tebyanRole || null;
          if (rawPath === "/requests/assign" || rawPath === "/requests/confirm" || rawPath === "/requests/start" || rawPath === "/requests/cancel") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT, CUT_EN);
            const assign = rawPath === "/requests/assign";
            if (!fieldsOk(assign ? ["request_id", "nurse_id"] : ["request_id"])) return void 0;
            const b = body.obj;
            if (typeof b.request_id !== "string" || !/^R\d{3,6}$/.test(b.request_id)) return fail(res, 404, "\u0644\u0627 \u064A\u0648\u062C\u062F \u0637\u0644\u0628 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", "There is no request with this number.");
            return stateCall(() => {
              let out;
              if (assign) out = state.assignRequest(b.request_id, typeof b.nurse_id === "string" ? b.nurse_id : null, actor());
              else if (rawPath === "/requests/confirm") out = state.confirmRequest(b.request_id, actor());
              else if (rawPath === "/requests/start") out = state.startRequest(b.request_id, actor());
              else out = state.cancelRequest(b.request_id, actor());
              return sendJson(res, 200, { request: out });
            });
          }
          if (rawPath === "/transfers/advance") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT, CUT_EN);
            if (!fieldsOk(["transfer_id", "to"])) return void 0;
            const b = body.obj;
            if (typeof b.transfer_id !== "string" || !/^T\d{3,6}$/.test(b.transfer_id)) return fail(res, 404, "\u0644\u0627 \u064A\u0648\u062C\u062F \u0646\u0642\u0644 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", "There is no transfer with this number.");
            return stateCall(() => sendJson(res, 200, { transfer: state.advanceTransfer(b.transfer_id, b.to, actor()) }));
          }
          if (rawPath === "/orlist/correct") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT, CUT_EN);
            if (!fieldsOk(["list_id", "cancelled", "reason"])) return void 0;
            const b = body.obj;
            return stateCall(() => sendJson(res, 200, state.correctOrList(typeof b.list_id === "string" ? b.list_id : null, b.cancelled, b.reason, actor())));
          }
          if (rawPath === "/settings/units/preview") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT, CUT_EN);
            if (!optionalOk(["capacity", "ratio", "rosterDay", "rosterEve", "rosterNight", "restore"])) return void 0;
            return stateCall(() => sendJson(res, 200, { preview: state.previewUnits(body.obj) }));
          }
          if (rawPath === "/prealert/cancel" || rawPath === "/prealert/update") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT, CUT_EN);
            const update = rawPath === "/prealert/update";
            if (!fieldsOk(update ? ["signal_id", "red", "yellow", "green", "cause", "eta_min"] : ["signal_id"])) return void 0;
            const b = body.obj;
            const sig = typeof b.signal_id === "string" ? state.signalOf(b.signal_id) : null;
            if (!sig) return fail(res, 404, "\u0644\u0627 \u062A\u0648\u062C\u062F \u0625\u0634\u0627\u0631\u0629 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", "There is no signal with this number.");
            if (sig.status !== "active") return fail(res, 409, "\u0623\u064F\u0644\u063A\u064A\u062A \u0647\u0630\u0647 \u0627\u0644\u0625\u0634\u0627\u0631\u0629 \u0623\u0648 \u0627\u0633\u062A\u064F\u0628\u062F\u0644\u062A \u0645\u0646 \u0642\u0628\u0644.", "This signal was already cancelled or replaced.");
            if (sig.arrived !== null) return fail(res, 409, "\u0633\u064F\u062C\u0651\u0644 \u0648\u0635\u0648\u0644 \u0647\u0630\u0647 \u0627\u0644\u0625\u0634\u0627\u0631\u0629\u060C \u0641\u0644\u0627 \u062A\u064F\u0644\u063A\u0649.", "Arrivals were recorded for this signal, so it cannot be cancelled.");
            let call = null, newId = null;
            if (update) {
              call = { red: b.red, yellow: b.yellow, green: b.green, cause: b.cause, etaMin: b.eta_min };
              const v = ems.validateCall(Object.assign({ signalId: "S001" }, call));
              if (!v.ok) return fail(res, 400, v.reason_ar);
              newId = state.nextSignalId(receiverMax("S"));
            }
            let cancel, result = null;
            try {
              cancel = await ems.sendCancel({ signalId: sig.id, reason: update ? "UPDATE" : "CANCEL", replacedBy: newId }, { port: mllpPort() });
              if (cancel.ack.code !== "AA") return fail(res, 409, cancel.ack.reason_ar || "\u0631\u0641\u0636 \u062A\u0628\u064A\u0627\u0646 \u0627\u0644\u0625\u0644\u063A\u0627\u0621.", "Tebyan refused the cancel.");
              if (update) result = await ems.sendPrealert(Object.assign({ signalId: newId }, call), { port: mllpPort() });
            } catch (e) {
              if (e && e.code === "ECONNREFUSED") return fail(res, 503, FEED_CUT, CUT_EN);
              throw e;
            }
            const aa = result ? result.acks.filter((a) => a.code === "AA").length : 0;
            log.append(update ? "prealert_update" : "prealert_cancel", update ? { signal_id: sig.id, replaced_by: newId, counts: { red: b.red, yellow: b.yellow, green: b.green }, cause: b.cause, eta_min: b.eta_min, acks_aa: aa, acks_ar: result.acks.length - aa } : { signal_id: sig.id });
            return sendJson(res, 200, update ? { signal_id: newId, replaces: sig.id, cancel: cancel.ack, acks: result.acks } : { signal_id: sig.id, status: "cancelled", ack: cancel.ack });
          }
          if (rawPath === "/whatif") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!optionalOk(["add_call", "nurse", "census_delta"])) return void 0;
            return stateCall(() => sendJson(res, 200, state.whatif(body.obj)));
          }
          if (rawPath === "/alerts/ack") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!fieldsOk(["alert_id"])) return void 0;
            const b = body.obj;
            if (typeof b.alert_id !== "string" || !/^N\d{3,6}$/.test(b.alert_id)) return fail(res, 404, "\u0644\u0627 \u064A\u0648\u062C\u062F \u062A\u0646\u0628\u064A\u0647 \u0628\u0647\u0630\u0627 \u0627\u0644\u0631\u0642\u0645.", "There is no alert with this number.");
            return stateCall(() => sendJson(res, 200, { alert: state.ackAlert(b.alert_id, req.tebyanRole || null) }));
          }
          if (rawPath === "/settings/planning") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!optionalOk(["level", "warn", "urgent", "restore"])) return void 0;
            return stateCall(() => sendJson(res, 200, { settings: state.setPlanning(body.obj) }));
          }
          if (rawPath === "/settings/units") {
            if (!feed.connected()) return fail(res, 503, FEED_CUT);
            if (!optionalOk(["capacity", "ratio", "rosterDay", "rosterEve", "rosterNight", "restore"])) return void 0;
            return stateCall(() => sendJson(res, 200, { settings: state.setUnits(body.obj) }));
          }
          if (body.bad) return fail(res, 400, BAD_REQUEST);
          if (Object.keys(body.obj).length) return fail(res, 400, "\u0627\u0644\u0637\u0644\u0628 \u0641\u064A\u0647 \u062D\u0642\u0644 \u063A\u064A\u0631 \u0645\u0639\u0631\u0648\u0641.");
          if (rawPath === "/feed/disconnect") {
            await feed.disconnect();
            state.setFeed(false);
            return sendJson(res, 200, { ok: true });
          }
          if (rawPath === "/feed/reconnect" || rawPath === "/reset") {
            if (!feed.connected()) {
              try {
                await feed.reconnect();
              } catch (e) {
                log.append("error", { code: typeof e.code === "string" ? e.code : "ELISTEN" });
                return fail(res, 500, "\u062A\u0639\u0630\u0651\u0631 \u0641\u062A\u062D \u062E\u0637 \u062D\u0643\u064A\u0645.");
              }
            }
            if (rawPath === "/feed/reconnect") state.setFeed(true);
            else {
              state.reset();
              state.recompute("reset");
            }
            return sendJson(res, 200, { ok: true });
          }
          return fail(res, 404, "\u063A\u064A\u0631 \u0645\u0648\u062C\u0648\u062F.");
        }
        function api(req, res) {
          setCommonHeaders(res);
          handle(req, res).catch((e) => {
            try {
              log.append("error", { code: e && typeof e.code === "string" ? e.code : "EINTERNAL" });
            } catch (x) {
            }
            if (!res.headersSent) fail(res, 500, "\u062E\u0637\u0623 \u062F\u0627\u062E\u0644\u064A \u0641\u064A \u062A\u0628\u064A\u0627\u0646.");
            else try {
              res.end();
            } catch (x) {
            }
          });
        }
        api.broadcast = broadcast;
        api.closeClients = closeClients;
        return api;
      }
      module.exports = { createApi, FEED_CUT };
    }
  });

  // src/server/main.js
  var require_main = __commonJS({
    "src/server/main.js"(exports, module) {
      "use strict";
      init_globals();
      var http = require_http();
      var path = require_path_browserify();
      var mllp = require_mllp();
      var { createReceiver } = require_receiver();
      var { createLog } = require_log();
      var { createState } = require_state();
      var { createApi } = require_api();
      var ROOT = path.resolve("/app/src/server", "..", "..");
      async function start({
        httpPort = 8080,
        mllpPort = 2575,
        dataDir = path.join(ROOT, "data"),
        consoleDir = path.join(ROOT, "console"),
        quiet = false,
        cloud = false,
        // tests only (tests/helpers.js startServer): a session with no role reads the whole state, not just the frame.
        // Production, the stage and the cloud worker never pass it.
        testFullState = false
      } = {}) {
        const log = createLog(path.join(dataDir, "log.jsonl"));
        let api = null;
        const state = createState({ dataDir, log, onChange: (v) => {
          if (api) api.broadcast(v);
        } });
        const receiver = createReceiver({ inboxPath: path.join(dataDir, "inbox.hl7"), onResult: state.onHl7, clock: () => state.simClock() });
        let listener = null;
        let actualMllp = 0;
        const abort = async (e, port) => {
          if (e && !e.tebyanPort) e.tebyanPort = port;
          try {
            if (listener) await listener.close();
          } catch (x) {
          }
          receiver.close();
          state.stop();
          log.close();
          throw e;
        };
        try {
          listener = await mllp.listen({ port: mllpPort, handle: receiver.handle });
        } catch (e) {
          return abort(e, mllpPort);
        }
        actualMllp = listener.port;
        const feed = {
          connected: () => listener !== null,
          async disconnect() {
            if (!listener) return;
            const l = listener;
            listener = null;
            await l.close();
          },
          async reconnect() {
            if (listener) return;
            listener = await mllp.listen({ port: actualMllp, handle: receiver.handle });
          }
        };
        api = createApi({ state, feed, consoleDir, mllpPort: () => actualMllp, receiverMax: (prefix) => receiver.maxNumber(prefix || "S"), log, cloud, testFullState: testFullState === true });
        const server = http.createServer(api);
        try {
          await new Promise((resolve, reject) => {
            server.once("error", reject);
            server.listen(httpPort, "127.0.0.1", () => {
              server.removeListener("error", reject);
              resolve();
            });
          });
        } catch (e) {
          return abort(e, httpPort);
        }
        const actualHttp = server.address().port;
        log.append("server_start", { node: process.version });
        state.recompute("start");
        if (!quiet) {
          process.stdout.write("\u062A\u0628\u064A\u0627\u0646 \xB7 \u0648\u0636\u0639 \u0627\u0644\u0645\u062D\u0627\u0643\u0627\u0629 (\u0645\u0631\u0636\u0649 \u0648\u0647\u0645\u064A\u0648\u0646) \xB7 Tebyan SIMULATION mode\n");
          process.stdout.write("http://127.0.0.1:" + actualHttp + "\n");
          process.stdout.write("MLLP 127.0.0.1:" + actualMllp + "\n");
          process.stdout.write("data: " + dataDir + " \xB7 \u0645\u062C\u0644\u062F \u0627\u0644\u0628\u064A\u0627\u0646\u0627\u062A\n");
        }
        let closing = null;
        function close() {
          if (closing) return closing;
          closing = (async () => {
            try {
              log.append("server_stop", {});
            } catch (e) {
            }
            api.closeClients();
            state.stop();
            await new Promise((res) => {
              server.close(() => res());
              if (server.closeAllConnections) server.closeAllConnections();
            });
            if (listener) {
              const l = listener;
              listener = null;
              await l.close();
            }
            receiver.close();
            log.close();
          })();
          return closing;
        }
        return { httpPort: actualHttp, mllpPort: actualMllp, state, log, close };
      }
      module.exports = { start };
      if (__require.main === module) {
        const envPort = (name, dflt) => {
          const v = process.env[name];
          if (v === void 0 || v === "") return dflt;
          if (!/^\d+$/.test(v) || Number(v) > 65535) {
            process.stderr.write(name + " is not a valid port\n");
            process.exit(2);
          }
          return Number(v);
        };
        const opts = { httpPort: envPort("TEBYAN_HTTP_PORT", 8080), mllpPort: envPort("TEBYAN_MLLP_PORT", 2575) };
        if (process.env.TEBYAN_DATA_DIR) opts.dataDir = path.resolve(process.env.TEBYAN_DATA_DIR);
        start(opts).then((srv) => {
          const stop = () => {
            srv.close().then(() => process.exit(0), () => process.exit(1));
          };
          process.on("SIGINT", stop);
          process.on("SIGTERM", stop);
        }, (e) => {
          if (e && e.code === "EADDRINUSE") {
            const n = e.tebyanPort || e.port;
            process.stderr.write("\u0627\u0644\u0645\u0646\u0641\u0630 " + n + " \u0645\u0633\u062A\u062E\u062F\u0645: \u0647\u0644 \u062A\u0628\u064A\u0627\u0646 \u064A\u0639\u0645\u0644 \u0641\u064A \u0646\u0627\u0641\u0630\u0629 \u0623\u062E\u0631\u0649\u061F\nport " + n + " is in use\n");
          } else {
            process.stderr.write("\u062A\u0639\u0630\u0651\u0631 \u062A\u0634\u063A\u064A\u0644 \u062A\u0628\u064A\u0627\u0646. Tebyan could not start" + (e && typeof e.code === "string" ? " (" + e.code + ")" : "") + "\n");
          }
          process.exit(1);
        });
      }
    }
  });

  // web/entry.js
  init_globals();
  var import_main = __toESM(require_main());
  var import_http = __toESM(require_http());
  var PORT = 20001;
  var ready = import_main.default.start({ httpPort: PORT, mllpPort: 40001, dataDir: "/tebyan/web", consoleDir: "/console", quiet: true, cloud: true }).then(() => import_http.default.handlerOn(PORT));
  var BASE = location.pathname.replace(/[^/]*$/, "");
  var isApi = (u) => u.origin === location.origin && u.pathname !== "/" && u.pathname !== "/video" && !/\.[a-z0-9]+$/i.test(u.pathname) && !(BASE !== "/" && u.pathname.startsWith(BASE));
  var cookie = "";
  function keepCookie(v) {
    [].concat(v).forEach((c) => {
      const m = /^\s*([^=;]+)=([^;]*)/.exec(String(c));
      if (m) cookie = m[1] + "=" + m[2];
    });
  }
  var bytes = (c) => typeof c === "string" ? new TextEncoder().encode(c) : new Uint8Array(c);
  function serve(handler, method, url, headers, body, stream) {
    return new Promise((resolve) => {
      const on = {};
      let fed = false;
      const req = {
        method,
        url,
        headers: Object.assign({}, headers, cookie ? { cookie } : {}),
        on(event, fn) {
          (on[event] = on[event] || []).push(fn);
          if (event === "end" && !fed) {
            fed = true;
            setTimeout(() => {
              if (body && body.length) (on.data || []).forEach((f) => f(import_buffer.Buffer.from(body)));
              (on.end || []).forEach((f) => f());
            }, 0);
          }
          return req;
        },
        resume() {
          return req;
        }
      };
      const closed = () => (on.close || []).forEach((f) => {
        try {
          f();
        } catch (e) {
        }
      });
      const hdr = new Headers();
      const chunks = [];
      let status = 200, sse = false;
      const res = {
        headersSent: false,
        setHeader(k, v) {
          if (String(k).toLowerCase() === "set-cookie") keepCookie(v);
          else hdr.set(k, String(v));
        },
        getHeader(k) {
          return hdr.get(k);
        },
        writeHead(s, h) {
          status = s;
          if (h) for (const k of Object.keys(h)) res.setHeader(k, h[k]);
          res.headersSent = true;
          if (stream && (hdr.get("content-type") || "").startsWith("text/event-stream")) {
            sse = true;
            stream.open(status);
            resolve(closed);
          }
          return res;
        },
        write(chunk) {
          if (sse) stream.chunk(typeof chunk === "string" ? chunk : new TextDecoder().decode(bytes(chunk)));
          else chunks.push(bytes(chunk));
          return true;
        },
        end(chunk) {
          if (chunk !== void 0 && chunk !== null) res.write(chunk);
          if (sse) {
            stream.done();
            return;
          }
          res.headersSent = true;
          let n = 0;
          for (const c of chunks) n += c.length;
          const all = new Uint8Array(n);
          let o = 0;
          for (const c of chunks) {
            all.set(c, o);
            o += c.length;
          }
          hdr.delete("content-length");
          if (stream) {
            stream.fail(status);
            resolve(closed);
            return;
          }
          const nobody = method === "HEAD" || status === 204 || status === 304;
          resolve(new Response(nobody ? null : all, { status, headers: hdr }));
        }
      };
      handler(req, res);
    });
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function(input, init) {
    const u = new URL(typeof input === "string" ? input : input.url, location.href);
    if (!isApi(u)) return realFetch(input, init);
    init = init || {};
    const method = (init.method || (typeof input === "string" ? "GET" : input.method) || "GET").toUpperCase();
    const headers = {};
    new Headers(init.headers || (typeof input === "string" ? void 0 : input.headers)).forEach((v, k) => {
      headers[k] = v;
    });
    const b = init.body;
    const body = b === void 0 || b === null ? null : bytes(typeof b === "string" ? b : b);
    return ready.then((h) => serve(h, method, u.pathname + u.search, headers, body, null));
  };
  var RealES = window.EventSource;
  var LocalEventSource = class {
    constructor(url) {
      this.url = String(url);
      this.readyState = 0;
      this.withCredentials = false;
      this.onopen = null;
      this.onmessage = null;
      this.onerror = null;
      this._l = {};
      this._buf = "";
      this._close = null;
      const u = new URL(this.url, location.href);
      const me = this;
      ready.then((h) => serve(h, "GET", u.pathname + u.search, { accept: "text/event-stream" }, null, {
        open() {
          me.readyState = 1;
          me._emit("open", new Event("open"));
        },
        chunk(t) {
          me._feed(t);
        },
        done() {
          me.readyState = 2;
          me._emit("error", new Event("error"));
        },
        fail() {
          me.readyState = 2;
          me._emit("error", new Event("error"));
        }
      })).then((closer) => {
        me._close = closer;
        if (me.readyState === 2 && closer) closer();
      });
    }
    _feed(t) {
      this._buf += t.replace(/\r\n/g, "\n");
      let i;
      while ((i = this._buf.indexOf("\n\n")) >= 0) {
        const block = this._buf.slice(0, i);
        this._buf = this._buf.slice(i + 2);
        let type = "message";
        const data = [];
        block.split("\n").forEach((line) => {
          if (line.startsWith("event:")) type = line.slice(6).trim();
          else if (line.startsWith("data:")) data.push(line.slice(5).replace(/^ /, ""));
        });
        if (data.length || type !== "message") this._emit(type, new MessageEvent(type, { data: data.join("\n") }));
      }
    }
    _emit(type, ev) {
      (this._l[type] || []).slice().forEach((f) => f.call(this, ev));
      const h = this["on" + type];
      if (typeof h === "function") h.call(this, ev);
    }
    addEventListener(t, f) {
      (this._l[t] = this._l[t] || []).push(f);
    }
    removeEventListener(t, f) {
      this._l[t] = (this._l[t] || []).filter((x) => x !== f);
    }
    close() {
      this.readyState = 2;
      if (this._close) this._close();
    }
  };
  LocalEventSource.CONNECTING = 0;
  LocalEventSource.OPEN = 1;
  LocalEventSource.CLOSED = 2;
  window.EventSource = function(url, opts) {
    const u = new URL(String(url), location.href);
    return isApi(u) ? new LocalEventSource(url) : new RealES(url, opts);
  };
  window.EventSource.CONNECTING = 0;
  window.EventSource.OPEN = 1;
  window.EventSource.CLOSED = 2;
  window.TebyanWeb = { ready, mode: "browser" };
})();
