import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import db from "../db/knex.js";

const login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await db("users").select("*").where("email", email).first();
    if (!user) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: "7d" }
    );

    return res.status(200).json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
      },
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const logout = async (req, res) => {
  return res.status(200).json({
    message: "Logged out successfully. Discard the token on the client.",
  });
};

const FALLBACK = {
  lastestPrescription: {
    prescriptionHeader: {
      doctorName: "Dr. Ahmed Khan",
      doctorSpecialty: "Cardiologist",
      visitDate: "2026-12-03",
      visitNo: "VIS-1001",
    },
    prescriptionList: [
      {
        brandName: "Panadol",
        dosage: "500 mg",
        frequency: "Twice a day",
        genericName: "Paracetamol",
        visitDate: "2026-12-03",
        visitNo: "VIS-1001",
      },
    ],
  },
  upcomingAppointment: [
    {
      bookingDate: "2026-12-08",
      bookingID: "BK-1001",
      doctorID: "DOC-101",
      doctorName: "Dr. Sarah Ahmed",
      doctorSpecialty: "Dermatologist",
      endTime: "11:30 AM",
      isAttended: "No",
      startTime: "11:00 AM",
    },
  ],
};

const valueOrFallback = (value, fallback) => {
  if (value === undefined || value === null || value === "") {
    return fallback;
  }
  return value;
};

const formatDate = (value, fallback) => {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toISOString().slice(0, 10);
};

const formatTime = (value, fallback) => {
  if (!value) return fallback;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return fallback;
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
  });
};

const formatDoctorName = (firstName, lastName, fallback) => {
  const name = `Dr. ${firstName || ""} ${lastName || ""}`.trim();
  return name === "Dr." ? fallback : name;
};

const formatSpecialty = (specialization, fallback) => {
  if (!specialization) return fallback;
  return specialization
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
};

const formatFrequency = (row) => {
  const times = [row.morning, row.afternoon, row.evening].filter(Boolean).length;
  if (times >= 3) return "Three times a day";
  if (times === 2) return "Twice a day";
  if (times === 1) return "Once a day";
  return "As prescribed";
};

const homepage = async (req, res) => {
  try {
    const userId = req.user?.id;
    const requestId = `REQ-${Date.now()}`;

    const latestPrescriptionRow = await db("prescriptions")
      .where("user_id", userId)
      .orderBy("create_at", "desc")
      .first();

    let lastestPrescription = FALLBACK.lastestPrescription;

    if (latestPrescriptionRow) {
      const visitDate = formatDate(
        latestPrescriptionRow.start_date || latestPrescriptionRow.create_at,
        FALLBACK.lastestPrescription.prescriptionHeader.visitDate
      );
      const visitNo = `VIS-${latestPrescriptionRow.id}`;

      const prescriptionRows = await db("prescriptions as p")
        .leftJoin("doctors as d", "p.doctor_id", "d.id")
        .select(
          "p.*",
          "d.first_name as doctor_first_name",
          "d.last_name as doctor_last_name",
          "d.specialization as doctor_specialty"
        )
        .where("p.user_id", userId)
        .andWhere("p.start_date", latestPrescriptionRow.start_date)
        .orderBy("p.id", "asc");

      const headerRow = prescriptionRows[0] || latestPrescriptionRow;

      lastestPrescription = {
        prescriptionHeader: {
          doctorName: formatDoctorName(
            headerRow.doctor_first_name,
            headerRow.doctor_last_name,
            FALLBACK.lastestPrescription.prescriptionHeader.doctorName
          ),
          doctorSpecialty: formatSpecialty(
            headerRow.doctor_specialty,
            FALLBACK.lastestPrescription.prescriptionHeader.doctorSpecialty
          ),
          visitDate,
          visitNo,
        },
        prescriptionList: (prescriptionRows.length
          ? prescriptionRows
          : [latestPrescriptionRow]
        ).map((row) => ({
          brandName: valueOrFallback(
            row.med_name,
            FALLBACK.lastestPrescription.prescriptionList[0].brandName
          ),
          dosage: valueOrFallback(
            row.dosage,
            FALLBACK.lastestPrescription.prescriptionList[0].dosage
          ),
          frequency: formatFrequency(row),
          genericName: valueOrFallback(
            row.med_type,
            FALLBACK.lastestPrescription.prescriptionList[0].genericName
          ),
          visitDate: formatDate(row.start_date || row.create_at, visitDate),
          visitNo: `VIS-${row.id}`,
        })),
      };
    }

    const upcomingRows = await db("appointments as a")
      .leftJoin("doctors as d", "a.doctor_id", "d.id")
      .select(
        "a.*",
        "d.first_name as doctor_first_name",
        "d.last_name as doctor_last_name",
        "d.specialization as doctor_specialty"
      )
      .where("a.user_id", userId)
      .whereIn("a.status", ["scheduled", "requested"])
      .andWhere("a.appointment_at", ">=", new Date())
      .orderBy("a.appointment_at", "asc")
      .limit(5);

    const upcomingAppointment = upcomingRows.length
      ? upcomingRows.map((row) => {
          const start = new Date(row.appointment_at);
          const end = Number.isNaN(start.getTime())
            ? null
            : new Date(start.getTime() + 30 * 60 * 1000);

          return {
            bookingDate: formatDate(
              row.appointment_at,
              FALLBACK.upcomingAppointment[0].bookingDate
            ),
            bookingID: `BK-${row.id}`,
            doctorID: row.doctor_id
              ? `DOC-${row.doctor_id}`
              : FALLBACK.upcomingAppointment[0].doctorID,
            doctorName: formatDoctorName(
              row.doctor_first_name,
              row.doctor_last_name,
              FALLBACK.upcomingAppointment[0].doctorName
            ),
            doctorSpecialty: formatSpecialty(
              row.doctor_specialty,
              FALLBACK.upcomingAppointment[0].doctorSpecialty
            ),
            endTime: formatTime(end, FALLBACK.upcomingAppointment[0].endTime),
            isAttended: row.status === "completed" ? "Yes" : "No",
            startTime: formatTime(
              row.appointment_at,
              FALLBACK.upcomingAppointment[0].startTime
            ),
          };
        })
      : FALLBACK.upcomingAppointment;

    return res.status(200).json({
      data: {
        lastestPrescription,
        upcomingAppointment,
      },
      error_message: null,
      request_id: requestId,
      status: 200,
      apiName: "HomeScreen",
    });
  } catch (error) {
    return res.status(500).json({
      data: {
        lastestPrescription: FALLBACK.lastestPrescription,
        upcomingAppointment: FALLBACK.upcomingAppointment,
      },
      error_message: error.message,
      request_id: `REQ-${Date.now()}`,
      status: 500,
      apiName: "HomeScreen",
    });
  }
};

const getAllUsers = async (req, res) => {
  try {
    const users = await db("users")
      .select("id", "name", "email", "created_at", "updated_at")
      .limit(10)
      .offset(0);
    res.json({
      status_code: 200,
      message: "Users fetched successfully",
      data: users,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const getUserById = async (req, res) => {
  try {
    const id = req.user?.id;
    if (!id) {
      return res.status(401).json({
        error: "Authorization token is required",
      });
    }
    const user = await db("users")
      .select("id", "name", "email", "created_at", "updated_at")
      .where("id", id)
      .first();
    res.json({
      status_code: 200,
      message: "User fetched successfully",
      data: user,
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
};

const userController = {
  login,
  logout,
  homepage,
  getAllUsers,
  getUserById,
};

export default userController;
