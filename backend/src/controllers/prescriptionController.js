import db from "../db/knex.js";

const PRESCRIPTION_FALLBACKS = {
  brandName: "Unknown medication",
  doctorName: "Doctor",
  doctorSpecialty: "General Practitioner",
  dosage: "Not available",
  frequency: "As prescribed",
  genericName: "Not available",
  visitDate: "Not available",
  visitNo: "VIS-UNKNOWN",
};

const valueOrFallback = (value, fallback) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  return value;
};

const formatDate = (value) => {
  if (!value) return PRESCRIPTION_FALLBACKS.visitDate;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return PRESCRIPTION_FALLBACKS.visitDate;
  return date.toISOString().slice(0, 10);
};

const formatDoctorName = (firstName, lastName) => {
  const name = `Dr. ${firstName || ""} ${lastName || ""}`.trim();
  return name === "Dr." ? PRESCRIPTION_FALLBACKS.doctorName : name;
};

const formatSpecialty = (specialization) => {
  if (!specialization) return PRESCRIPTION_FALLBACKS.doctorSpecialty;
  return specialization
    .split("_")
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const formatFrequency = (row) => {
  const times = [row.morning, row.afternoon, row.evening].filter(Boolean).length;
  if (times >= 3) return "Three times a day";
  if (times === 2) return "Twice a day";
  if (times === 1) return "Once a day";
  return PRESCRIPTION_FALLBACKS.frequency;
};

const mapPrescriptionDetail = (row) => ({
  brandName: valueOrFallback(row.med_name, PRESCRIPTION_FALLBACKS.brandName),
  doctorName: formatDoctorName(row.doctor_first_name, row.doctor_last_name),
  doctorSpecialty: formatSpecialty(row.doctor_specialty),
  dosage: valueOrFallback(row.dosage, PRESCRIPTION_FALLBACKS.dosage),
  frequency: formatFrequency(row),
  genericName: PRESCRIPTION_FALLBACKS.genericName,
  visitDate: formatDate(row.start_date || row.create_at),
  visitNo: row.id != null ? `VIS-${row.id}` : PRESCRIPTION_FALLBACKS.visitNo,
});

const authenticatedUserId = (req, res) => {
  const userId = Number(req.user?.id);
  if (!Number.isInteger(userId) || userId <= 0) {
    res.status(401).json({
      error: "Authorization token is required",
    });
    return null;
  }
  return userId;
};

// GET /prescriptions
export const getPrescriptions = async (req, res) => {
  try {
    const userId = authenticatedUserId(req, res);
    if (!userId) return;

    const prescriptions = await db("prescriptions as p")
      .leftJoin("doctors as d", "p.doctor_id", "d.id")
      .where("p.user_id", userId)
      .orderBy("p.id", "desc")
      .select(
        "p.*",
        "d.first_name as doctor_first_name",
        "d.last_name as doctor_last_name",
        "d.specialization as doctor_specialty"
      );

    return res.status(200).json({
      data: {
        prescriptionDetail: prescriptions.map(mapPrescriptionDetail),
      },
      error_message: null,
      request_id: `REQ-PRESCRIPTION-${Date.now()}`,
      status: 200,
      apiName: "PrescriptionDetail",
    });
  } catch (error) {
    console.error("Get prescriptions error:", error);

    return res.status(500).json({
      data: {
        prescriptionDetail: [],
      },
      error_message: error.message,
      request_id: `REQ-PRESCRIPTION-${Date.now()}`,
      status: 500,
      apiName: "PrescriptionDetail",
    });
  }
};

// POST /prescriptions
export const createPrescription = async (req, res) => {
  try {
    const userId = authenticatedUserId(req, res);
    if (!userId) return;

    const {
      doctor_id,
      med_name,
      med_type,
      dosage,
      morning,
      afternoon,
      evening,
      instructions,
      start_date,
      end_date,
    } = req.body;

    if (!doctor_id || !med_name || !med_type || !dosage || !start_date) {
      return res.status(400).json({
        message: "Please provide all required prescription fields",
      });
    }

    if (
      typeof morning !== "boolean" ||
      typeof afternoon !== "boolean" ||
      typeof evening !== "boolean"
    ) {
      return res.status(400).json({
        message: "Morning, afternoon and evening must be true or false",
      });
    }

    const user = await db("users").where({ id: userId }).first();

    if (!user) {
      return res.status(404).json({
        message: "Patient not found",
      });
    }

    const doctor = await db("doctors").where({ id: doctor_id }).first();

    if (!doctor) {
      return res.status(404).json({
        message: "Doctor not found",
      });
    }

    const [newPrescription] = await db("prescriptions")
      .insert({
        user_id: userId,
        doctor_id,
        med_name,
        med_type,
        dosage,
        morning,
        afternoon,
        evening,
        instructions: instructions || null,
        start_date,
        end_date: end_date || null,
      })
      .returning("*");

    return res.status(201).json({
      message: "Prescription created successfully",
      data: newPrescription,
    });
  } catch (error) {
    console.error("Create prescription error:", error);

    return res.status(500).json({
      message: "Failed to create prescription",
      error: error.message,
    });
  }
};

const prescriptionController = {
  getPrescriptions,
  createPrescription,
};

export default prescriptionController;
