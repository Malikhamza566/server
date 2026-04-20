const asyncHandler = require("express-async-handler");
const Application = require("../models/Application");
const Job = require("../models/Job");

// @desc    Apply to a job
// @route   POST /api/applications/:jobId
// @access  Private (Candidate)
const applyToJob = asyncHandler(async (req, res) => {
  const { jobId } = req.params;
  const { coverLetter } = req.body;

  const job = await Job.findById(jobId);
  if (!job || !job.isActive) {
    res.status(404);
    throw new Error("Job not found or no longer active");
  }

  // Check already applied
  const alreadyApplied = await Application.findOne({
    job: jobId,
    candidate: req.user._id,
  });
  if (alreadyApplied) {
    res.status(400);
    throw new Error("You have already applied to this job");
  }

  const resumeData = req.file
    ? {
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
      }
    : null;

  const application = await Application.create({
    job: jobId,
    candidate: req.user._id,
    resume: resumeData,
    coverLetter,
  });

  // Increment applications count
  await Job.findByIdAndUpdate(jobId, { $inc: { applicationsCount: 1 } });

  await application.populate("job", "title companyName location");

  res.status(201).json({ success: true, application });
});

// @desc    Get applications for a candidate
// @route   GET /api/applications/my-applications
// @access  Private (Candidate)
const getMyApplications = asyncHandler(async (req, res) => {
  const applications = await Application.find({ candidate: req.user._id })
    .populate("job", "title companyName location type salary isActive")
    .sort("-createdAt");

  res.json({ success: true, count: applications.length, applications });
});

// @desc    Get applications for a specific job (employer)
// @route   GET /api/applications/job/:jobId
// @access  Private (Employer)
const getJobApplications = asyncHandler(async (req, res) => {
  const job = await Job.findById(req.params.jobId);

  if (!job) {
    res.status(404);
    throw new Error("Job not found");
  }

  if (job.employer.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized to view these applications");
  }

  const applications = await Application.find({ job: req.params.jobId })
    .populate("candidate", "name email bio")
    .sort("-createdAt");

  res.json({ success: true, count: applications.length, applications });
});

// @desc    Update application status (employer)
// @route   PUT /api/applications/:id/status
// @access  Private (Employer)
const updateApplicationStatus = asyncHandler(async (req, res) => {
  const { status, notes } = req.body;
  const application = await Application.findById(req.params.id).populate("job");

  if (!application) {
    res.status(404);
    throw new Error("Application not found");
  }

  if (application.job.employer.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized");
  }

  application.status = status || application.status;
  application.notes = notes || application.notes;
  await application.save();

  res.json({ success: true, application });
});

// @desc    Withdraw application (candidate)
// @route   DELETE /api/applications/:id
// @access  Private (Candidate)
const withdrawApplication = asyncHandler(async (req, res) => {
  const application = await Application.findById(req.params.id);

  if (!application) {
    res.status(404);
    throw new Error("Application not found");
  }

  if (application.candidate.toString() !== req.user._id.toString()) {
    res.status(403);
    throw new Error("Not authorized");
  }

  await application.deleteOne();
  await Job.findByIdAndUpdate(application.job, {
    $inc: { applicationsCount: -1 },
  });

  res.json({ success: true, message: "Application withdrawn" });
});

module.exports = {
  applyToJob,
  getMyApplications,
  getJobApplications,
  updateApplicationStatus,
  withdrawApplication,
};
