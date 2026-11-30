import {
  getAllPatients,
  createPatient,
  updatePatient,
} from "../services/patientService.js";

export const getPatients = async (req, res) => {
  try {
    // Get patients according to the authenticated user's role
    const patients = await getAllPatients(req.user);

    return res.status(200).json({
      message: "Patients retrieved successfully.",
      count: patients.length,
      patients
    });

  } catch (error) {
    console.error("Error retrieving patients:", error);

    if (error.message.includes("permission")) {
      return res.status(403).json({
        message: error.message
      });
    }

    return res.status(500).json({
      message: "Internal server error."
    });
  }
};

export const createPatientController = async (req, res) => {
  try {
    const {
      first_name,
      last_name,
      date_of_birth,
      phone,
      email,
      address,
      medical_notes
    } = req.body;

    // Validate required fields
    if (!first_name || !last_name || !phone) {
      return res.status(400).json({
        message: "First name, last name and phone are required."
      });
    }

    // Validate field types and empty strings
    if (
      typeof first_name !== "string" ||
      typeof last_name !== "string" ||
      typeof phone !== "string" ||
      !first_name.trim() ||
      !last_name.trim() ||
      !phone.trim()
    ) {
      return res.status(400).json({
        message: "Invalid patient information."
      });
    }

    if (
      first_name.trim().length > 100 ||
      last_name.trim().length > 100 ||
      phone.trim().length > 30
    ) {
      return res.status(400).json({
        message: "Names must be 100 characters or fewer and phone must be 30 characters or fewer."
      });
    }

    // Validate optional email
    if (
      email !== undefined &&
      email !== null &&
      (typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    ) {
      return res.status(400).json({
        message: "Invalid email address."
      });
    }
    if (typeof email === "string" && email.trim().length > 255) {
      return res.status(400).json({
        message: "Email must be 255 characters or fewer."
      });
    }

    // Validate date format if provided
    if (date_of_birth !== undefined && date_of_birth !== null) {
      if (
        typeof date_of_birth !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date_of_birth) ||
        Number.isNaN(Date.parse(date_of_birth)) ||
        new Date(`${date_of_birth}T00:00:00.000Z`)
          .toISOString().slice(0, 10) !== date_of_birth ||
        date_of_birth > new Date().toISOString().slice(0, 10)
      ) {
        return res.status(400).json({
          message: "Invalid date of birth."
        });
      }
    }

    // Validate optional text fields
    if (
      (address !== undefined && address !== null &&
        typeof address !== "string") ||
      (medical_notes !== undefined && medical_notes !== null &&
        typeof medical_notes !== "string")
    ) {
      return res.status(400).json({
        message: "Address and medical notes must be text."
      });
    }

    const patient = await createPatient({
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      date_of_birth: date_of_birth || null,
      phone: phone.trim(),
      email: email?.trim() || null,
      address: address?.trim() || null,
      medical_notes: medical_notes?.trim() || null
    });

    return res.status(201).json({
      message: "Patient created successfully.",
      patient
    });

  } catch (error) {
    console.error("Error creating patient:", error);

    return res.status(500).json({
      message: "Internal server error."
    });
  }
};

export const updatePatientController = async (req, res) => {
  try {
    const patientId = Number(req.params.id);

    if (!Number.isInteger(patientId) || patientId <= 0) {
      return res.status(400).json({
        message: "Invalid patient ID.",
      });
    }

    const {
      first_name,
      last_name,
      date_of_birth,
      phone,
      email,
      address,
      medical_notes,
    } = req.body;

    // Validate required fields
    if (
      !first_name ||
      !last_name ||
      !phone ||
      typeof first_name !== "string" ||
      typeof last_name !== "string" ||
      typeof phone !== "string" ||
      !first_name.trim() ||
      !last_name.trim() ||
      !phone.trim()
    ) {
      return res.status(400).json({
        message: "First name, last name and phone are required.",
      });
    }

    if (
      first_name.trim().length > 100 ||
      last_name.trim().length > 100 ||
      phone.trim().length > 30
    ) {
      return res.status(400).json({
        message: "Names must be 100 characters or fewer and phone must be 30 characters or fewer.",
      });
    }

    // Validate optional email
    if (
      email !== undefined &&
      email !== null &&
      (typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))
    ) {
      return res.status(400).json({
        message: "Invalid email address.",
      });
    }
    if (typeof email === "string" && email.trim().length > 255) {
      return res.status(400).json({
        message: "Email must be 255 characters or fewer.",
      });
    }

    // Validate date of birth
    if (date_of_birth !== undefined && date_of_birth !== null) {
      if (
        typeof date_of_birth !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date_of_birth) ||
        Number.isNaN(Date.parse(date_of_birth)) ||
        new Date(`${date_of_birth}T00:00:00.000Z`)
          .toISOString()
          .slice(0, 10) !== date_of_birth ||
        date_of_birth > new Date().toISOString().slice(0, 10)
      ) {
        return res.status(400).json({
          message: "Invalid date of birth.",
        });
      }
    }

    // Validate optional text fields
    if (
      (address !== undefined &&
        address !== null &&
        typeof address !== "string") ||
      (medical_notes !== undefined &&
        medical_notes !== null &&
        typeof medical_notes !== "string")
    ) {
      return res.status(400).json({
        message: "Address and medical notes must be text.",
      });
    }

    const patient = await updatePatient(patientId, {
      first_name: first_name.trim(),
      last_name: last_name.trim(),
      date_of_birth: date_of_birth || null,
      phone: phone.trim(),
      email: email?.trim() || null,
      address: address?.trim() || null,
      medical_notes: medical_notes?.trim() || null,
    });

    // Patient not found
    if (!patient) {
      return res.status(404).json({
        message: "Patient not found.",
      });
    }

    return res.status(200).json({
      message: "Patient updated successfully.",
      patient,
    });

  } catch (error) {
    console.error("Error updating patient:", error);

    return res.status(500).json({
      message: "Internal server error.",
    });
  }
};

//What is new here?
//HTTP status	Meaning
//201	Patient successfully created
//400	Invalid or missing input
//500	Unexpected server/database error