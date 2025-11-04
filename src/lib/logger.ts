import pino from 'pino';
import fs from 'fs';

const logDir = './logs';
if (!fs.existsSync(logDir)) {
  fs.mkdirSync(logDir);
}

// Define targets for the transport
const targets = [
  // Console transport for development
  {
    level: process.env.LOG_LEVEL ?? 'info',
    target: 'pino-pretty',
    options: {
      colorize: true,
      destination: 1, // stdout - this is the default but being explicit is fine
    },
  },
  // File transport
  {
    level: 'trace', // Log everything from trace level up to the file
    target: 'pino/file',
    options: {
      destination: `${logDir}/server.log`,
      mkdir: true,
      sync: false, // for better performance
    },
  },
];

// In production, we might not want pino-pretty
if (process.env.NODE_ENV === 'production') {
    // Keep only the file transport, or switch to a different stdout formatter
    targets.shift();
}

const transport = pino.transport({ targets });

export const logger = pino({
  level: 'trace', // Set the lowest level here to allow transports to filter
});

// Re-assign the transport to the logger instance
// This is a workaround for some environments where transports need to be re-initialized
logger.pino = transport;
