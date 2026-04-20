const express = require("express");
const router = express.Router();
const {
  getJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  getMyJobs,
  toggleSaveJob,
} = require("../controllers/jobController");
const { protect, employerOnly, candidateOnly } = require("../middleware/auth");

router.get("/", getJobs);
router.get("/my-jobs", protect, employerOnly, getMyJobs);
router.get("/:id", getJob);
router.post("/", protect, employerOnly, createJob);
router.put("/:id", protect, employerOnly, updateJob);
router.delete("/:id", protect, employerOnly, deleteJob);
router.post("/:id/save", protect, candidateOnly, toggleSaveJob);

module.exports = router;
