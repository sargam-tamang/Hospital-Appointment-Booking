
import db from "../db/knex.js";

// GET all doctors
// export const getDoctors = async (req, res) => {
//     try {
//         const doctors = await db("doctors")
//             .select("*")
//             .orderBy("id", "desc");

//         return res.status(200).json({
//             success: true,
//             message: "Doctors fetched successfully",
//             data: doctors
//         });

//     } catch (error) {
//         return res.status(500).json({
//             success: false,
//             error: error.message
//         });
//     }
// };


export const getDoctors = async (req, res) => {
    try {
        const {
            lat = 51.5048, // default location is UEL london
            lng = 0.0583,
            radius = 20000,
            speciality = "general_practitioner"
        } = req.query;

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

        let query = db("doctors as d")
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
            );


        if (speciality) {
            query.where("d.specialization", speciality);
        }

        query.orderBy("distance_meters", "asc");

        //implement pagination
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const total = await query.clone().clearSelect().clearOrder().count("d.id as total").first();
        const totalPages = Math.ceil(total.total / limit);
        const paginatedDoctors = await query.limit(limit).offset(offset);

        return res.status(200).json({
            success: true,
            message: "Nearby doctors fetched successfully",
            data: paginatedDoctors,
            currentPage: page,
            totalPages: totalPages
        });

    } catch (error) {
        return res.status(500).json({
            success: false,
            error: error.message
        });
    }
};



// CREATE doctor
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

        // Validate required fields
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


// GET doctor by ID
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
}

export default docController;
