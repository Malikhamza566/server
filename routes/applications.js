const express = require("express");
const router = express.Router();
const {
  applyToJob,
  getMyApplications,
  getJobApplications,
  updateApplicationStatus,
  withdrawApplication,
} = require("../controllers/applicationController");
const { protect, employerOnly, candidateOnly } = require("../middleware/auth");
const upload = require("../middleware/upload");

router.post("/:jobId", protect, candidateOnly, upload.single("resume"), applyToJob);
router.get("/my-applications", protect, candidateOnly, getMyApplications);
router.get("/job/:jobId", protect, employerOnly, getJobApplications);
router.put("/:id/status", protect, employerOnly, updateApplicationStatus);
router.delete("/:id", protect, candidateOnly, withdrawApplication);

module.exports = router;
