const jwt = require("jsonwebtoken");
const asyncHandler = require("express-async-handler");
const User = require("../models/User");

const protect = asyncHandler(async (req, res, next) => {
  let token;

  if (
    req.headers.authorization &&
    req.headers.authorization.startsWith("Bearer")
  ) {
    token = req.headers.authorization.split(" ")[1];
  } else if (req.cookies?.token) {
    token = req.cookies.token;
  }

  if (!token) {
    res.status(401);
    throw new Error("Not authorized, no token");
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = await User.findById(decoded.id).select("-password");
    if (!req.user) {
      res.status(401);
      throw new Error("User not found");
    }
    next();
  } catch (error) {
    res.status(401);
    throw new Error("Not authorized, token failed");
  }
});

const employerOnly = (req, res, next) => {
  if (req.user?.role !== "employer") {
    res.status(403);
    throw new Error("Access denied: Employers only");
  }
  next();
};

const candidateOnly = (req, res, next) => {
  if (req.user?.role !== "candidate") {
    res.status(403);
    throw new Error("Access denied: Candidates only");
  }
  next();
};

module.exports = { protect, employerOnly, candidateOnly };
