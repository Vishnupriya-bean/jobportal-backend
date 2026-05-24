require('dotenv').config();
const app = require('./src/app');
const connectDB = require('./src/config/database');

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  await connectDB();

  const server = app.listen(PORT, () => {
    console.log(`
  ╔══════════════════════════════════════════════╗
  ║   AP Employment & Skill Development Portal   ║
  ║   Server running on port ${PORT}                ║
  ║   Mode: ${process.env.NODE_ENV || 'development'}                        ║
  ╚══════════════════════════════════════════════╝
    `);
  });

  // Handle unhandled rejections
  process.on('unhandledRejection', (err) => {
    console.error('❌ Unhandled Rejection:', err.message);
    server.close(() => process.exit(1));
  });

  process.on('uncaughtException', (err) => {
    console.error('❌ Uncaught Exception:', err.message, err.stack);
    process.exit(1);
  });

  process.on('SIGTERM', () => {
    console.log('👋 SIGTERM received. Shutting down gracefully...');
    server.close(() => {
      console.log('✅ Process terminated.');
    });
  });
};

startServer();
