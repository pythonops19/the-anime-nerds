
const path = require("path");

require("dotenv").config({
    path: path.join(__dirname, ".env")
});

const mongoose = require("mongoose");
const bcrypt = require("bcrypt");
const Admin = require("./Admin");

async function createAdmin() {
    try {
        if (
            !process.env.MONGO_URI ||
            !process.env.ADMIN_USERNAME ||
            !process.env.ADMIN_PASSWORD
        ) {
            throw new Error("Missing required environment variables.");
        }

        await mongoose.connect(process.env.MONGO_URI);

        const existingAdmin = await Admin.findOne({
            username: process.env.ADMIN_USERNAME
        });

        const hashedPassword = await bcrypt.hash(
            process.env.ADMIN_PASSWORD,
            12
        );

        if (existingAdmin) {
            existingAdmin.password = hashedPassword;
            await existingAdmin.save();

            console.log("Admin password updated successfully!");
        } else {
            await Admin.create({
                username: process.env.ADMIN_USERNAME,
                password: hashedPassword
            });

            console.log("Admin account created successfully!");
        }

    } catch (error) {
        console.log("Admin creation error:", error.message);

    } finally {
        await mongoose.disconnect();
    }
}

createAdmin();
