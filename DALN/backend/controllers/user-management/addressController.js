
import userModel from "../../models/user/userModel.js";

// ===============================
// ADD ADDRESS
// ===============================
const addAddress = async (req, res) => {
    try {
        const userId = req.body.userId;
        const addressData = req.body.address;

        if (!userId) {
            return res.json({
                success: false,
                message: "User ID is missing"
            });
        }

        if (!addressData) {
            return res.json({
                success: false,
                message: "Address information is missing"
            });
        }

        const user = await userModel.findById(userId);

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        const {
            label,
            firstName,
            lastName,
            street,
            city,
            state,
            zipcode,
            country,
            phone,
            isDefault
        } = addressData;

        // Validate required fields
        if (
            !label ||
            !firstName ||
            !lastName ||
            !street ||
            !city ||
            !country ||
            !phone
        ) {
            return res.json({
                success: false,
                message: "Please fill in all required fields"
            });
        }

        // First address automatically becomes default
        const shouldBeDefault =
            user.addresses.length === 0 || isDefault === true;

        // Remove default from other addresses
        if (shouldBeDefault) {
            user.addresses.forEach(address => {
                address.isDefault = false;
            });
        }

        user.addresses.push({
            label: label.trim(),
            firstName: firstName.trim(),
            lastName: lastName.trim(),
            street: street.trim(),
            city: city.trim(),
            state: state || "",
            zipcode: zipcode || "",
            country: country.trim(),
            phone: phone.trim(),
            isDefault: shouldBeDefault
        });

        await user.save();

        return res.json({
            success: true,
            message: "Address added successfully",
            data: user.addresses
        });

    } catch (error) {
        console.error("Add address error:", error);

        return res.status(500).json({
            success: false,
            message: error.message || "Error adding address"
        });
    }
};


// ===============================
// GET ALL ADDRESSES
// ===============================
const getAddresses = async (req, res) => {
    try {
        const userId = req.body.userId;

        if (!userId) {
            return res.json({
                success: false,
                message: "User ID is missing"
            });
        }

        const user = await userModel
            .findById(userId)
            .select("addresses");

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        return res.json({
            success: true,
            data: user.addresses
        });

    } catch (error) {
        console.error("Get addresses error:", error);

        return res.status(500).json({
            success: false,
            message: "Error fetching addresses"
        });
    }
};


// ===============================
// UPDATE ADDRESS
// ===============================
const updateAddress = async (req, res) => {
    try {
        const userId = req.body.userId;
        const { addressId, addressData } = req.body;

        if (!userId || !addressId || !addressData) {
            return res.json({
                success: false,
                message: "Missing address information"
            });
        }

        const user = await userModel.findById(userId);

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        const address = user.addresses.id(addressId);

        if (!address) {
            return res.json({
                success: false,
                message: "Address not found"
            });
        }

        const allowedFields = [
            "label",
            "firstName",
            "lastName",
            "street",
            "city",
            "state",
            "zipcode",
            "country",
            "phone"
        ];

        allowedFields.forEach(field => {
            if (addressData[field] !== undefined) {
                address[field] = addressData[field];
            }
        });

        if (addressData.isDefault === true) {
            user.addresses.forEach(item => {
                item.isDefault = false;
            });

            address.isDefault = true;
        }

        await user.save();

        return res.json({
            success: true,
            message: "Address updated successfully",
            data: user.addresses
        });

    } catch (error) {
        console.error("Update address error:", error);

        return res.status(500).json({
            success: false,
            message: "Error updating address"
        });
    }
};


// ===============================
// DELETE ADDRESS
// ===============================
const deleteAddress = async (req, res) => {
    try {
        const userId = req.body.userId;
        const { addressId } = req.body;

        if (!userId || !addressId) {
            return res.json({
                success: false,
                message: "Missing address information"
            });
        }

        const user = await userModel.findById(userId);

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        const address = user.addresses.id(addressId);

        if (!address) {
            return res.json({
                success: false,
                message: "Address not found"
            });
        }

        const wasDefault = address.isDefault;

        address.deleteOne();

        // If deleted address was default,
        // automatically set another address as default.
        if (wasDefault && user.addresses.length > 0) {
            user.addresses[0].isDefault = true;
        }

        await user.save();

        return res.json({
            success: true,
            message: "Address deleted successfully",
            data: user.addresses
        });

    } catch (error) {
        console.error("Delete address error:", error);

        return res.status(500).json({
            success: false,
            message: "Error deleting address"
        });
    }
};


// ===============================
// SET DEFAULT ADDRESS
// ===============================
const setDefaultAddress = async (req, res) => {
    try {
        const userId = req.body.userId;
        const { addressId } = req.body;

        if (!userId || !addressId) {
            return res.json({
                success: false,
                message: "Missing address information"
            });
        }

        const user = await userModel.findById(userId);

        if (!user) {
            return res.json({
                success: false,
                message: "User not found"
            });
        }

        const address = user.addresses.id(addressId);

        if (!address) {
            return res.json({
                success: false,
                message: "Address not found"
            });
        }

        user.addresses.forEach(item => {
            item.isDefault = false;
        });

        address.isDefault = true;

        await user.save();

        return res.json({
            success: true,
            message: "Default address updated successfully",
            data: user.addresses
        });

    } catch (error) {
        console.error("Set default address error:", error);

        return res.status(500).json({
            success: false,
            message: "Error setting default address"
        });
    }
};


export {
    addAddress,
    getAddresses,
    updateAddress,
    deleteAddress,
    setDefaultAddress
};
