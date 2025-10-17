const mongoose = require('mongoose');
require('dotenv').config();

const connectDB = async () => {
    try {
        const conn = await mongoose.connect(process.env.MONGODB_URI, {
            serverSelectionTimeoutMS: 10000, // Increase timeout to 10s
            socketTimeoutMS: 45000, // Close sockets after 45s
            family: 4, // Force IPv4, helps with some DNS issues
        });
        console.log(`MongoDB Connected: ${conn.connection.host}`);
        return conn;
    } catch (error) {
        console.error(`MongoDB Connection Error: ${error.message}`);
        console.error('Troubleshooting tips:');
        console.error('1. Check your internet connection');
        console.error('2. Verify MongoDB Atlas cluster is running');
        console.error('3. Check IP whitelist in MongoDB Atlas (allow 0.0.0.0/0 for testing)');
        console.error('4. Try changing DNS servers or add &directConnection=false to URI');
        process.exit(1);
    }
};

module.exports = connectDB;