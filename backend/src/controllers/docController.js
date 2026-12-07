import db from "../db/knex.js";
import redis from "../redis/redis.js";
import { getLatLngFromAddress } from "../utils/geocode.js";
import { getH3Index, getNeighbouringCells } from "../utils/h3.js";

const CACHE_TTL = 10 * 24 * 60 * 60; // 10 days, in seconds

const DOCTOR_FIELD_FALLBACKS = {
    aboutDoctor: "Registered doctor with qualified skills.",
    doctorExperience: "Not available",
    doctorID: "DOC-UNKNOWN",
    doctorImageUrl: "",
    doctorName: "Doctor",
    doctorType: "Specialist",
    specialtyID: "SPEC-UNKNOWN",
    specialtyImageURL: "",
    specialtyName: "General Practitioner",
};

const valueOrFallback = (value, fallback) => {
    if (value === null || value === undefined || value === "") {
        return fallback;
    }
    return value;
};

const formatSpecialtyName = (specialization) => {
    if (!specialization) {
        return DOCTOR_FIELD_FALLBACKS.specialtyName;
    }

    return specialization
        .split("_")
        .filter(Boolean)
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(" ");
};

const mapDoctorListItem = (doctor) => {
    const fullName = [doctor.first_name, doctor.last_name]
        .filter(Boolean)
        .join(" ")
        .trim();

    return {
        aboutDoctor: valueOrFallback(doctor.about, DOCTOR_FIELD_FALLBACKS.aboutDoctor),
        doctorExperience: DOCTOR_FIELD_FALLBACKS.doctorExperience,
        doctorID: doctor.id != null ? `DOC-${doctor.id}` : DOCTOR_FIELD_FALLBACKS.doctorID,
        doctorImageUrl: DOCTOR_FIELD_FALLBACKS.doctorImageUrl,
        doctorName: fullName ? `Dr. ${fullName}` : DOCTOR_FIELD_FALLBACKS.doctorName,
        doctorType: doctor.specialization
            ? (doctor.specialization === "general_practitioner" ? "General Practitioner" : "Specialist")
            : DOCTOR_FIELD_FALLBACKS.doctorType,
        specialtyID: doctor.specialization
            ? `SPEC-${String(doctor.specialization).toUpperCase()}`
            : DOCTOR_FIELD_FALLBACKS.specialtyID,
        specialtyImageURL: DOCTOR_FIELD_FALLBACKS.specialtyImageURL,
        specialtyName: formatSpecialtyName(doctor.specialization),
    };
};

const getCachedDoctors = async (key) => {
    try {
        const cached = await redis.get(key);
        if (!cached) {
            console.log("Redis miss:", key);
            return null;
        }
        console.log("Redis hit:", key);
        return JSON.parse(cached);
    } catch (error) {
        console.error("Redis get failed:", error.message);
        return null;
    }
};

const setCachedDoctors = async (key, value) => {
    console.log("setCachedDoctors", key, value);
    try {
        await redis.set(key, JSON.stringify(value), "EX", CACHE_TTL);
        console.log("Redis set:", key);
    } catch (error) {
        console.error("Redis set failed:", error.message);
    }
};

const unionNeighbouringCellsDoctors = async (h3Index, speciality) => {
    const cacheKey = `doctors:${h3Index}:${speciality || "all"}`;
    const cachedDoctors = await getCachedDoctors(cacheKey);
    if (Array.isArray(cachedDoctors) && cachedDoctors.length > 0) {
        return cachedDoctors;
    }

    const neighbouringCells = getNeighbouringCells(h3Index);
    console.log("neighbouringCells", neighbouringCells);

    const query = db("doctors as d")
        .join("hospitals as h", "d.hospital_id", "h.id")
        .select(
            "d.*",
            "h.name as hospital_name",
            "h.latitude as hospital_latitude",
            "h.longitude as hospital_longitude"
        )
        .whereIn("h.h3_res6", neighbouringCells)
        .limit(3);

    if (speciality) {
        query.where("d.specialization", speciality);
    }

    const neighbouringCellsDoctors = await query;
    if (neighbouringCellsDoctors.length > 0) {
        await setCachedDoctors(cacheKey, neighbouringCellsDoctors);
    }
    return neighbouringCellsDoctors;
};

export const getDoctors = async (req, res) => {
    try {
        const {
            radius = 20000,
            address = "University of east london",
            speciality = "general_practitioner"
        } = req.query;

        const { lat, lng } = await getLatLngFromAddress(address);

        const latitude = Number(lat);
        const longitude = Number(lng);
        const searchRadius = Number(radius);

        if (
            !Number.isFinite(latitude) ||
            !Number.isFinite(longitude) ||
            latitude < -90 ||
            latitude > 90 ||
            longitude < -180 ||
            longitude > 180 ||
            !Number.isFinite(searchRadius) ||
            searchRadius <= 0 ||
            searchRadius > 100000
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid location or search radius"
            });
        }

        const query = db("doctors as d")
            .join("hospitals as h", "d.hospital_id", "h.id")
            .select(
                "d.*",
                "h.name as hospital_name",
                "h.latitude as hospital_latitude",
                "h.longitude as hospital_longitude"
            )
            .select(
                db.raw(
                    `ST_Distance(
                        h.location,
                        ST_SetSRID(
                            ST_MakePoint(?, ?),
                            4326
                        )::geography
                    ) AS distance_meters`,
                    [longitude, latitude]
                )
            )
            .whereRaw(
                `ST_DWithin(
                    h.location,
                    ST_SetSRID(
                        ST_MakePoint(?, ?),
                        4326
                    )::geography,
                    ?
                )`,
                [longitude, latitude, searchRadius]
            )
            .orderBy("distance_meters", "asc");

        if (speciality) {
            query.where("d.specialization", speciality);
        }

        const page = parseInt(req.query.page, 10) || 1;
        const limit = parseInt(req.query.limit, 10) || 10;
        const h3Index = getH3Index(latitude, longitude);

        const [nearbyDoctors, neighbouringCellsDoctors] = await Promise.all([
            query,
            unionNeighbouringCellsDoctors(h3Index, speciality),
        ]);

        const uniqueDoctors = [...nearbyDoctors, ...neighbouringCellsDoctors].filter(
            (doctor, index, self) => index === self.findIndex((item) => item.id === doctor.id)
        );

        const offset = (page - 1) * limit;
        const totalPages = Math.max(1, Math.ceil(uniqueDoctors.length / limit));
        const paginatedDoctors = uniqueDoctors.slice(offset, offset + limit);

        const result = {
            success: true,
            message: "Nearby doctors fetched successfully",
            data: {
                availability: null,
                doctors: paginatedDoctors.map(mapDoctorListItem),
            },
            currentPage: page,
            totalPages,
            error_message: null,
            request_id: `REQ-DOCTOR-${Date.now()}`,
            status: 200,
            apiName: "DoctorList",
        };

        return res.status(200).json(result);

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

export const createDoctor = async (req, res) => {
    try {
        const {
            first_name,
            last_name,
            about,
            email,
            hospital_id,
            specialization
        } = req.body;

        if (
            !first_name ||
            !last_name ||
            !about ||
            !email ||
            !hospital_id
        ) {
            return res.status(400).json({
                success: false,
                message: "All required fields must be provided"
            });
        }

        const [doctor] = await db("doctors")
            .insert({
                first_name,
                last_name,
                about,
                email,
                hospital_id,
                specialization
            })
            .returning("*");

        return res.status(201).json({
            success: true,
            message: "Doctor created successfully",
            data: doctor
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

export const getDocById = async (req, res) => {
    try {
        const { id } = req.params;

        const doctor = await db("doctors")
            .where("id", id)
            .first();

        if (!doctor) {
            return res.status(404).json({
                success: false,
                message: "Doctor not found"
            });
        }

        return res.status(200).json({
            success: true,
            message: "Doctor fetched successfully",
            data: doctor
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
};

const docController = {
    getDoctors,
    createDoctor,
    getDocById,
};

export default docController;
