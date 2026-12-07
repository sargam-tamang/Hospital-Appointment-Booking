import db from "../db/knex.js";

const pickRandom = (values) => values[Math.floor(Math.random() * values.length)];

const RANDOM_DOCTOR_NAMES = ["Dr. Ahmed Khan", "Dr. Sarah Ahmed", "Dr. Michael James"];
const RANDOM_SPECIALTIES = ["Cardiologist", "Dermatologist", "General Practitioner"];
const RANDOM_IMAGE_URLS = [
    "https://example.com/images/doctor1.jpg",
    "https://example.com/images/doctor2.jpg",
    "https://example.com/images/doctor3.jpg",
];
const RANDOM_CANCELLATION_REASONS = [
    "Patient requested cancellation",
    "Doctor unavailable",
    "Schedule conflict",
];
const RANDOM_TIMES = ["09:00 AM", "11:00 AM", "02:30 PM", "04:00 PM"];

const formatDate = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toISOString().slice(0, 10);
};

const formatTime = (value) => {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return null;
    return date.toLocaleTimeString("en-US", {
        hour: "2-digit",
        minute: "2-digit",
    });
};

const randomDate = () => {
    const date = new Date();
    date.setDate(date.getDate() + Math.floor(Math.random() * 30));
    return date.toISOString().slice(0, 10);
};

const formatDoctorName = (firstName, lastName) => {
    const name = `Dr. ${firstName || ""} ${lastName || ""}`.trim();
    return name === "Dr." ? null : name;
};

const formatSpecialty = (specialization) => {
    if (!specialization) return null;
    return specialization
        .split("_")
        .filter(Boolean)
        .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
        .join(" ");
};

const mapAppointment = (row) => {
    const start = row.appointment_at ? new Date(row.appointment_at) : null;
    const hasStart = start && !Number.isNaN(start.getTime());
    const end = hasStart ? new Date(start.getTime() + 30 * 60 * 1000) : null;
    const bookingDate = formatDate(row.appointment_at) || randomDate();
    const isCancelled = row.status === "cancelled";

    return {
        bookingDate,
        bookingID: row.id != null
            ? `BK-${bookingDate.replace(/-/g, "")}-${row.id}`
            : `BK-${bookingDate.replace(/-/g, "")}-${Math.floor(1000 + Math.random() * 9000)}`,
        cancellationReason: isCancelled ? pickRandom(RANDOM_CANCELLATION_REASONS) : null,
        cancelledDate: isCancelled ? (formatDate(row.updated_at) || randomDate()) : null,
        doctorID: row.doctor_id != null
            ? `DOC-${row.doctor_id}`
            : `DOC-${Math.floor(100 + Math.random() * 900)}`,
        doctorImageUrl: pickRandom(RANDOM_IMAGE_URLS),
        doctorName: formatDoctorName(row.doctor_first_name, row.doctor_last_name) || pickRandom(RANDOM_DOCTOR_NAMES),
        doctorSpecialty: formatSpecialty(row.doctor_specialty) || pickRandom(RANDOM_SPECIALTIES),
        endTime: formatTime(end) || pickRandom(RANDOM_TIMES),
        isAttended: row.status ? (row.status === "completed" ? "Yes" : "No") : pickRandom(["Yes", "No"]),
        startTime: formatTime(row.appointment_at) || pickRandom(RANDOM_TIMES),
    };
};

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

export const getAppointments = async(req, res) => {
    try {
        const user_id = authenticatedUserId(req, res);
        if (!user_id) return;
        const { status } = req.query;
        let query = db("appointments as a")
            .leftJoin("doctors as d", "a.doctor_id", "d.id")
            .select(
                "a.*",
                "d.first_name as doctor_first_name",
                "d.last_name as doctor_last_name",
                "d.specialization as doctor_specialty"
            )
            .where("a.user_id", user_id);

        if (status) {
            query = query.where("a.status", status);
        }

        const appointments = await query.limit(10).offset(0).orderBy("a.appointment_at", "desc");

        return res.status(200).json({
            data: {
                appointments: appointments.map(mapAppointment),
            },
            error_message: null,
            request_id: `REQ-APPOINTMENT-${Date.now()}`,
            status: 200,
            apiName: "UpComingAppointment",
        });
    } catch (error) {
        return res.status(500).json({
            data: {
                appointments: [],
            },
            error_message: error.message,
            request_id: `REQ-APPOINTMENT-${Date.now()}`,
            status: 500,
            apiName: "UpComingAppointment",
        });
    }
}

export const createAppointment = async(req, res) =>{
    try {
        const user_id = authenticatedUserId(req, res);
        if (!user_id) return;
        const { doctor_id, appointment_at } = req.body;
    
        // Validate required fields
        if (!doctor_id || !appointment_at) {
          return res.status(400).json({
            status_code: 400,
            message: "Doctor ID and appointment date are required",
          });
        }
    
        // Validate doctor ID
        if (!Number.isInteger(Number(doctor_id)) || Number(doctor_id) <= 0) {
          return res.status(400).json({
            status_code: 400,
            message: "Invalid doctor ID",
          });
        }
    
        // Validate appointment date
        const appointmentDate = new Date(appointment_at);
    
        if (Number.isNaN(appointmentDate.getTime()) || appointmentDate <= new Date()) {
          return res.status(400).json({
            status_code: 400,
            message: "Please provide a valid future appointment date",
          });
        }
    
        const email = typeof req.user?.email === "string" ? req.user.email : "";
        const user = await db("users")
          .where((builder) => {
            builder.where("id", user_id);
            if (email) builder.orWhere("email", email);
          })
          .first();

        if (!user) {
          return res.status(401).json({
            error: "Please log in again",
          });
        }
    
        // Check if doctor exists
        const doctor = await db("doctors")
          .where({ id: Number(doctor_id) })
          .first();
    
        if (!doctor) {
          return res.status(404).json({
            status_code: 400,
            message: "Doctor not found",
          });
        }
    
        // Create appointment
        const now = new Date();
    
        const [appointment] = await db("appointments")
          .insert({
            user_id: user.id,
            doctor_id: Number(doctor_id),
            appointment_at: appointmentDate,
            status: "scheduled",
            created_at: now,
            updated_at: now,
          })
          .returning("*")
    
        return res.status(200).json({
          success: true,
          message: "Appointment booked successfully",
          data: appointment,
        });
      } catch (error) {
        res.status(500).json({ error: error.message });
      }
}


export const cancelAppointment = async (req, res) => {
    try {
        const appointment_id = req.params.id;

        const updated = await db("appointments")
            .where("id", appointment_id)
            .update({
                status: "cancelled"
            })
            .returning("*");

        if (!updated.length) {
            return res.status(404).json({
                success: false,
                message: "Appointment not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Appointment successfully cancelled",
            data: updated[0]
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
};


const appointmentController = {
    getAppointments,
    createAppointment,
    cancelAppointment
}

export default appointmentController;