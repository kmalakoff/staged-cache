// Shared by the unit tests and the child-process workers; ES5 so Node 0.8 runs it as is.
var crypto = require('crypto');
var fs = require('fs');
var path = require('path');
var verifySha256 = require('staged-cache').verifySha256;

var CONTENT = 'pinned artifact contents\n';
var FOLDER_FILES = { 'a.txt': 'alpha\n', 'b.txt': 'beta\n', 'c.txt': 'gamma\n' };

function sha(text) {
  return crypto.createHash('sha256').update(text).digest('hex');
}

// Holds each caller until `parties` callers have arrived, then releases them all together.
function barrier(parties) {
  var waiting = [];
  return function (release) {
    waiting.push(release);
    if (waiting.length < parties) return;
    var all = waiting;
    waiting = [];
    for (var i = 0; i < all.length; i++) all[i]();
  };
}

// A file job: build writes the file once `gate` (a barrier) lets it, so callers sharing a gate build at the same time.
function fileSteps(counter, gate) {
  return {
    verify: verifySha256(sha(CONTENT)),
    build: function (staging, cb) {
      counter.builds++;
      function write() {
        fs.writeFile(staging, CONTENT, cb);
      }
      gate ? gate(write) : write();
    },
  };
}

// A folder job: build writes several files; verify checks each file's hash, as a corpus or checkout check would.
function folderSteps(counter, gate) {
  var names = Object.keys(FOLDER_FILES);
  return {
    verify: function (dir, cb) {
      var i = 0;
      (function next() {
        if (i >= names.length) return cb(null, true);
        var name = names[i++];
        verifySha256(sha(FOLDER_FILES[name]))(path.join(dir, name), function (err, valid) {
          if (err) return cb(err);
          if (!valid) return cb(null, false);
          next();
        });
      })();
    },
    build: function (staging, cb) {
      counter.builds++;
      fs.mkdir(staging, function (err) {
        if (err) return cb(err);
        var i = 0;
        (function next() {
          if (i >= names.length) return gate ? gate(cb) : cb();
          var name = names[i++];
          fs.writeFile(path.join(staging, name), FOLDER_FILES[name], function (err) {
            err ? cb(err) : next();
          });
        })();
      });
    },
  };
}

module.exports = { barrier: barrier, CONTENT: CONTENT, FOLDER_FILES: FOLDER_FILES, sha: sha, fileSteps: fileSteps, folderSteps: folderSteps };
