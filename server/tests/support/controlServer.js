import { Server } from 'node:net';

// Loaded into a server process by tests, which control it by sending messages.
process.on('message', (message) => {
  if (message === 'never close') {
    // Stands for any fault that keeps shutdown from finishing.
    Server.prototype.close = function close() {
      return this;
    };
    return;
  }
  // Windows cannot deliver a signal to another process without killing it, so the
  // message makes the server's own handlers run instead.
  process.emit(message, message);
});
// Listening must not keep the server alive: whether it exits by itself is under test.
process.channel.unref();
