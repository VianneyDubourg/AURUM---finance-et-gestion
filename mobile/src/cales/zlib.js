const { deflateSync, inflateSync } = require('fflate');
module.exports = { deflateRawSync: x => Buffer.from(deflateSync(x)), inflateRawSync: x => Buffer.from(inflateSync(x)) };
