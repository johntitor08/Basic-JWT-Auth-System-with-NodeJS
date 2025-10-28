import express from "express";
import jsonwebtoken from "jsonwebtoken";
import dotenv from "dotenv";
import { verifyToken } from "./middleware/auth.js";

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

const user = {
  id: 1,
  username: "johndoe",
  role: "admin",
  password: "password123",
};

let refreshTokens = [];

// Login route to generate JWT
app.post("/login", (req, res) => {
  if (
    req.body.username !== user.username ||
    req.body.password !== user.password
  ) {
    return res.status(401).json({
      success: false,
      message: "Invalid credentials",
    });
  }

  const accessToken = jsonwebtoken.sign(
    user,
    process.env.ACCESS_TOKEN_SECRET_KEY,
    {
      expiresIn: "1h",
    }
  );

  const refreshToken = jsonwebtoken.sign(
    user,
    process.env.REFRESH_TOKEN_SECRET_KEY
  );

  refreshTokens.push(refreshToken);

  res.status(200).json({ accessToken, refreshToken });
});

// Public route
app.get("/public", (req, res) => {
  res.status(200).send("This is a public endpoint accessible to everyone.");
});

// Protected route
app.get("/protected", verifyToken, (req, res) => {
  res
    .status(200)
    .send(`This is a protected endpoint. Welcome, ${req.user.username}!`);
});

// Token refresh route
app.post("/refresh", (req, res) => {
  if (!req.body) {
    return res.status(400).json({
      success: false,
      message: "Request body is missing",
    });
  }

  const { refreshToken } = req.body;

  if (!refreshToken || !refreshTokens.includes(refreshToken)) {
    return res.status(403).json({
      success: false,
      message: "Refresh token is invalid or missing",
    });
  }

  try {
    const decoded = jsonwebtoken.verify(
      refreshToken,
      process.env.REFRESH_TOKEN_SECRET_KEY
    );
    const accessToken = jsonwebtoken.sign(
      { id: decoded.id, username: decoded.username, role: decoded.role },
      process.env.ACCESS_TOKEN_SECRET_KEY,
      { expiresIn: "1h" }
    );
    res.status(200).json({ accessToken });
  } catch (error) {
    return res.status(401).json({
      success: false,
      message: "Invalid or expired refresh token",
    });
  }
});

// Logout route to invalidate refresh token
app.post("/logout", (req, res) => {
  refreshTokens = refreshTokens.filter((t) => t !== token);
  res.status(200).json({
    success: true,
    message: "Logged out successfully",
  });
});

app.listen(PORT, () => {
  console.log(`Server is running on http://localhost:${PORT}`);
});
