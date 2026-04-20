const asyncHandler = require("express-async-handler");
const Job = require("../models/Job");
const User = require("../models/User");

// @desc    Get all jobs (with search, filters, pagination)
// @route   GET /api/jobs
// @access  Public
const getJobs = asyncHandler(async (req, res) => {
  const {
    search,
    location,
    type,
    minSalary,
    maxSalary,
    page = 1,
    limit = 10,
    sort = "-createdAt",
  } = req.query;

  const query = { isActive: true };

  // Text search
  if (search) {
    query.$or = [
      { title: { $regex: search, $options: "i" } },
      { description: { $regex: search, $options: "i" } },
      { companyName: { $regex: search, $options: "i" } },
    ];
  }

  // Location filter
  if (location) {
    query.location = { $regex: location, $options: "i" };
  }

  // Type filter
  if (type) {
    query.type = { $in: type.split(",") };
  }

  // Salary filter
  if (minSalary || maxSalary) {
    query["salary.min"] = {};
    if (minSalary) query["salary.min"].$gte = Number(minSalary);
    if (maxSalary) query["salary.max"] = { $lte: Number(maxSalary) };
  }

  const skip = (Number(page) - 1) * Number(limit);
  const total = await Job.countDocuments(query);
  const jobs = await Job.find(query)
    .populate("employer", "name company")
    .sort(sort)
    .skip(skip)
    .limit(Number(limit));

  res.json({
    success: true,
    total,
    page: Number(page),
    pages: Math.ceil(total / Number(limit)),
    jobs,
  });
});

// @desc    Get single job
// @route   GET /api/jobs/:id
// @access  Public
const getJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id).populate(
    "employer",
    "name email company bio"
  );
  if (!job) {
    res.status(404);
    throw new Error("Job not found");
  }
  res.json({ success: true, job });
});

// @desc    Create job
// @route   POST /api/jobs
// @access  Private (Employer)
const createJob = asyncHandler(async (req, res) => {
  const {
    title,
    description,
    requirements,
    salary,
    location,
    type,
    category,
    deadline,
  } = req.body;

  const job = await Job.create({
    title,
    description,
    requirements,
    salary,
    location,
    type,
    category,
    deadline,
    employer: req.user._id,
    companyName: req.user.company || req.user.name,
  });

  res.status(201).json({ success: true, job });
});

// @desc    Update job
// @route   PUT /api/jobs/:id
// @access  Private (Employer - owner)
const updateJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);

  if (!job) {
    res.status(404);
    throw new Error("Job not found");
  }

  if (job.employer.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to update this job");
  }

  const updated = await Job.findByIdAndUpdate(req.params.id, req.body, {
    new: true,
    runValidators: true,
  });

  res.json({ success: true, job: updated });
});

// @desc    Delete job
// @route   DELETE /api/jobs/:id
// @access  Private (Employer - owner)
const deleteJob = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.id);

  if (!job) {
    res.status(404);
    throw new Error("Job not found");
  }

  if (job.employer.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to delete this job");
  }

  await job.deleteOne();
  res.json({ success: true, message: "Job deleted successfully" });
});

// @desc    Get employer's own jobs
// @route   GET /api/jobs/my-jobs
// @access  Private (Employer)
const getMyJobs = asyncHandler(async (req, res) => {
  const jobs = await Job.find({ employer: req.user._id }).sort("-createdAt");
  res.json({ success: true, count: jobs.length, jobs });
});

// @desc    Save / unsave job
// @route   POST /api/jobs/:id/save
// @access  Private (Candidate)
const toggleSaveJob = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  const jobId = req.params.id;

  const isSaved = user.savedJobs.includes(jobId);
  if (isSaved) {
    user.savedJobs = user.savedJobs.filter((id) => id.toString() !== jobId);
  } else {
    user.savedJobs.push(jobId);
  }

  await user.save();
  res.json({
    success: true,
    saved: !isSaved,
    message: isSaved ? "Job removed from saved" : "Job saved successfully",
  });
});

module.exports = {
  getJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  getMyJobs,
  toggleSaveJob,
};
