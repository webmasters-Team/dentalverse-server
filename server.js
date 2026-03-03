require("dotenv").config();
const express = require("express");
const cors = require("cors");
const nodemailer = require("nodemailer");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());

// --- FOLDER PATH LOGIC ---
// 1. Get the path to the 'test' folder
const testFolder = path.resolve(__dirname, "..", "test");
// 2. Get the path to the 'test/main' folder
const mainFolder = path.resolve(__dirname, "..", "test", "main");

// Serve files from 'test' (this handles /css and /js)
app.use(express.static(testFolder));
// Serve files from 'test/main' (this handles /signup.html)
app.use(express.static(mainFolder));

/**
 * EXPLICIT ROUTE FOR SIGNUP
 * If the static middleware above fails for any reason, 
 * this route forces the server to grab the correct file.
 */
app.get("/signup.html", (req, res) => {
    res.sendFile(path.join(mainFolder, "signup.html"));
});

// --- NODEMAILER CONFIG ---
const transporter = nodemailer.createTransport({
    service: "gmail",
    auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASS,
    },
});

// --- VERIFY SUCCESS PAGE ---
const verifyHtml = `
<!DOCTYPE html>
<html lang="ko">
<head>
    <meta charset="utf-8" />
    <title>Identity Verified</title>
    <style>
        :root { --brand: #1893CD; }
        body { font-family: sans-serif; background: #f3f4f6; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; }
        .box { background: white; padding: 40px; border-radius: 12px; text-align: center; box-shadow: 0 4px 12px rgba(0,0,0,0.1); width: 400px; }
        button { background: var(--brand); color: white; border: none; padding: 12px 24px; border-radius: 8px; cursor: pointer; font-size: 16px; margin-top: 20px; width: 100%; font-weight: bold; }
    </style>
</head>
<body>
    <div class="box">
        <h2>Identity Verified</h2>
        <p>Email confirmed! Click below to open the signup page.</p>
        <button id="confirmBtn">Confirm & Go to Signup</button>
    </div>
    <script>
        document.getElementById("confirmBtn").addEventListener("click", () => {
            // This will now find http://localhost:5000/signup.html
            window.location.href = window.location.origin + "/signup.html" + window.location.search;
        });
    </script>
</body>
</html>
`;

app.get("/verify-success", (req, res) => {
    res.send(verifyHtml);
});

app.post("/send-verification", async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "Email is required" });

    const verificationLink = "http://localhost:5000/verify-success?email=" + encodeURIComponent(email) + "&verifyEmailToken=7e8138fe-767d-4c31-a0a2-638cbeda3c3e";

    try {
        await transporter.sendMail({
            from: '"Dentalverse" <' + process.env.EMAIL_USER + '>',
            to: email,
            subject: "Verify your identity",
            html: '<div style="text-align: center;"><h2>Verify Identity</h2><p>Click below to confirm.</p><a href="' + verificationLink + '" style="background:#1893CD; color:white; padding:10px 20px; text-decoration:none; border-radius:5px; display:inline-block;">Confirm Email</a></div>',
        });
        res.json({ success: true });
    } catch (err) {
        res.status(500).json({ error: "Failed to send email" });
    }
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log("-----------------------------------------");
    console.log("SERVER RUNNING: http://localhost:5000");
    console.log("HTML FOLDER: " + mainFolder);
    console.log("-----------------------------------------");
});