const fs = require('fs');
const http = require('http');

const file = fs.readFileSync('test-upload.txt');
const boundary = '----WebKitFormBoundary' + Math.random().toString(16).slice(2);
const payload = Buffer.concat([
  Buffer.from(`--${boundary}\r\nContent-Disposition: form-data; name="file"; filename="test-upload.txt"\r\nContent-Type: text/plain\r\n\r\n`),
  file,
  Buffer.from(`\r\n--${boundary}\r\nContent-Disposition: form-data; name="option"\r\n\r\nTEST\r\n--${boundary}\r\nContent-Disposition: form-data; name="problem_detail"\r\n\r\nauto-test\r\n--${boundary}--\r\n`)
]);

const options = {
  method: 'POST',
  headers: {
    'Content-Type': 'multipart/form-data; boundary=' + boundary,
    'Content-Length': payload.length
  },
  hostname: 'localhost',
  port: 5000,
  path: '/api/upload-option'
};

const req = http.request(options, (res) => {
  console.log('status', res.statusCode);
  res.setEncoding('utf8');
  res.on('data', (d) => console.log(d));
});

req.on('error', (e) => console.error('request error', e));
req.write(payload);
req.end();