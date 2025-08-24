import { Router } from "express";
import { ProviderModel } from "../models/Provider";
import { verifyJwt } from "../middleware/auth";

const router = Router();

// Helper function to check authentication
function checkAuth(req: any, res: any) {
  if (!req.user) {
    res.status(401).json({ message: "User not authenticated" });
    return false;
  }
  return true;
}

// Get all providers (for admin/customer search)
router.get("/", async (req, res) => {
  try {
    const { 
      category, 
      verified, 
      available, 
      minRating, 
      maxDistance,
      membershipTier,
      skillLevel,
      page = 1,
      limit = 20
    } = req.query;

    const filter: any = {};

    if (category) filter.category = category;
    if (verified !== undefined) filter.verified = verified === 'true';
    if (available !== undefined) filter.available = available === 'true';
    if (minRating) filter.rating = { $gte: parseFloat(minRating as string) };
    if (membershipTier) filter.membershipTier = membershipTier;
    if (skillLevel) filter.skillLevel = skillLevel;

    const providers = await ProviderModel.find(filter)
      .populate('userId', 'name email')
      .sort({ trustScore: -1, rating: -1 })
      .limit(parseInt(limit as string))
      .skip((parseInt(page as string) - 1) * parseInt(limit as string));

    const total = await ProviderModel.countDocuments(filter);

    res.json({
      providers,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / parseInt(limit as string))
      }
    });
  } catch (error) {
    console.error("Get providers error:", error);
    res.status(500).json({ message: "Failed to get providers" });
  }
});

// Get provider by ID
router.get("/:id", async (req, res) => {
  try {
    const provider = await ProviderModel.findById(req.params.id)
      .populate('userId', 'name email');

    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    res.json(provider);
  } catch (error) {
    console.error("Get provider error:", error);
    res.status(500).json({ message: "Failed to get provider" });
  }
});

// Get provider profile (authenticated)
router.get("/profile/me", verifyJwt, async (req, res) => {
  try {
    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }
    const provider = await ProviderModel.findOne({ userId: req.user.userId })
      .populate('userId', 'name email');

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    res.json(provider);
  } catch (error) {
    console.error("Get provider profile error:", error);
    res.status(500).json({ message: "Failed to get provider profile" });
  }
});

// Update provider profile
router.put("/profile/me", verifyJwt, async (req, res) => {
  try {
    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const allowedUpdates = [
      'description', 'phone', 'portfolio', 'certifications', 'languages',
      'availability', 'serviceRadius', 'emergencyWork', 'emergencyCharge',
      'bankDetails', 'upiId', 'membershipTier', 'insuranceOpted',
      'emergencyContact', 'preferences', 'yearsOfExperience', 'skillLevel'
    ];

    allowedUpdates.forEach(field => {
      if (req.body[field] !== undefined) {
        (provider as any)[field] = req.body[field];
      }
    });

    // Recalculate trust score
    provider.trustScore = provider.calculateTrustScore();
    
    await provider.save();

    res.json({ 
      message: "Profile updated successfully",
      trustScore: provider.trustScore
    });
  } catch (error) {
    console.error("Update provider profile error:", error);
    res.status(500).json({ message: "Failed to update profile" });
  }
});

// Update availability
router.put("/availability", verifyJwt, async (req, res) => {
  try {
    const { day, timeSlot, available } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    await provider.updateAvailability(day, timeSlot, available);

    res.json({ message: "Availability updated successfully" });
  } catch (error) {
    console.error("Update availability error:", error);
    res.status(500).json({ message: "Failed to update availability" });
  }
});

// Add portfolio item
router.post("/portfolio", verifyJwt, async (req, res) => {
  try {
    const { name, type, size, url } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const portfolioItem = {
      name,
      type,
      size,
      url,
      uploadedAt: new Date()
    };

    await provider.addPortfolioItem(portfolioItem);

    // Recalculate trust score
    provider.trustScore = provider.calculateTrustScore();
    await provider.save();

    res.json({ 
      message: "Portfolio item added successfully",
      trustScore: provider.trustScore
    });
  } catch (error) {
    console.error("Add portfolio item error:", error);
    res.status(500).json({ message: "Failed to add portfolio item" });
  }
});

// Remove portfolio item
router.delete("/portfolio/:index", verifyJwt, async (req, res) => {
  try {
    const index = parseInt(req.params.index);

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    if (index >= 0 && index < provider.portfolio.length) {
      provider.portfolio.splice(index, 1);
      
      // Recalculate trust score
      provider.trustScore = provider.calculateTrustScore();
      await provider.save();

      res.json({ 
        message: "Portfolio item removed successfully",
        trustScore: provider.trustScore
      });
    } else {
      res.status(400).json({ message: "Invalid portfolio item index" });
    }
  } catch (error) {
    console.error("Remove portfolio item error:", error);
    res.status(500).json({ message: "Failed to remove portfolio item" });
  }
});

// Add certification
router.post("/certifications", verifyJwt, async (req, res) => {
  try {
    const { name, type, size, url, issuingAuthority, validUntil } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const certification = {
      name,
      type,
      size,
      url,
      issuingAuthority,
      validUntil: validUntil ? new Date(validUntil) : undefined,
      uploadedAt: new Date()
    };

    await provider.addCertification(certification);

    // Recalculate trust score
    provider.trustScore = provider.calculateTrustScore();
    await provider.save();

    res.json({ 
      message: "Certification added successfully",
      trustScore: provider.trustScore
    });
  } catch (error) {
    console.error("Add certification error:", error);
    res.status(500).json({ message: "Failed to add certification" });
  }
});

// Remove certification
router.delete("/certifications/:index", verifyJwt, async (req, res) => {
  try {
    const index = parseInt(req.params.index);

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    if (index >= 0 && index < provider.certifications.length) {
      provider.certifications.splice(index, 1);
      
      // Recalculate trust score
      provider.trustScore = provider.calculateTrustScore();
      await provider.save();

      res.json({ 
        message: "Certification removed successfully",
        trustScore: provider.trustScore
      });
    } else {
      res.status(400).json({ message: "Invalid certification index" });
    }
  } catch (error) {
    console.error("Remove certification error:", error);
    res.status(500).json({ message: "Failed to remove certification" });
  }
});

// Update earnings (called after successful booking completion)
router.put("/earnings", verifyJwt, async (req, res) => {
  try {
    const { amount, platformFee } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    await provider.updateEarnings(amount, platformFee);

    res.json({ 
      message: "Earnings updated successfully",
      totalEarnings: provider.totalEarnings,
      platformFees: provider.platformFees
    });
  } catch (error) {
    console.error("Update earnings error:", error);
    res.status(500).json({ message: "Failed to update earnings" });
  }
});

// Get earnings dashboard
router.get("/earnings/dashboard", verifyJwt, async (req, res) => {
  try {
    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const earningsData = {
      totalEarnings: provider.totalEarnings,
      platformFees: provider.platformFees,
      netEarnings: provider.totalEarnings - provider.platformFees,
      withdrawalHistory: provider.withdrawalHistory,
      recentWithdrawals: provider.withdrawalHistory
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
        .slice(0, 10)
    };

    res.json(earningsData);
  } catch (error) {
    console.error("Get earnings dashboard error:", error);
    res.status(500).json({ message: "Failed to get earnings dashboard" });
  }
});

// Create support ticket
router.post("/support", verifyJwt, async (req, res) => {
  try {
    const { subject, description, priority = "medium" } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const ticketData = {
      subject,
      description,
      priority
    };

    await provider.createSupportTicket(ticketData);

    res.json({ message: "Support ticket created successfully" });
  } catch (error) {
    console.error("Create support ticket error:", error);
    res.status(500).json({ message: "Failed to create support ticket" });
  }
});

// Get support tickets
router.get("/support", verifyJwt, async (req, res) => {
  try {
    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    res.json(provider.supportTickets);
  } catch (error) {
    console.error("Get support tickets error:", error);
    res.status(500).json({ message: "Failed to get support tickets" });
  }
});

// Update support ticket status
router.put("/support/:ticketId", verifyJwt, async (req, res) => {
  try {
    const { ticketId } = req.params;
    const { status } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const ticket = provider.supportTickets.find(t => t.id === ticketId);
    if (!ticket) {
      return res.status(404).json({ message: "Support ticket not found" });
    }

    ticket.status = status;
    if (status === "resolved") {
      ticket.resolvedAt = new Date();
    }

    await provider.save();

    res.json({ message: "Support ticket updated successfully" });
  } catch (error) {
    console.error("Update support ticket error:", error);
    res.status(500).json({ message: "Failed to update support ticket" });
  }
});

// Get performance metrics
router.get("/performance", verifyJwt, async (req, res) => {
  try {
    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    const performanceData = {
      totalBookings: provider.totalBookings,
      completedBookings: provider.completedBookings,
      cancelledBookings: provider.cancelledBookings,
      completionRate: provider.totalBookings > 0 
        ? (provider.completedBookings / provider.totalBookings) * 100 
        : 0,
      averageResponseTime: provider.averageResponseTime,
      customerSatisfactionScore: provider.customerSatisfactionScore,
      trustScore: provider.trustScore,
      verificationStatus: provider.verificationStatus,
      membershipTier: provider.membershipTier
    };

    res.json(performanceData);
  } catch (error) {
    console.error("Get performance metrics error:", error);
    res.status(500).json({ message: "Failed to get performance metrics" });
  }
});

// Update location
router.put("/location", verifyJwt, async (req, res) => {
  try {
    const { longitude, latitude } = req.body;

    const provider = await ProviderModel.findOne({ userId: req.user.userId });

    if (!provider) {
      return res.status(404).json({ message: "Provider profile not found" });
    }

    provider.location.coordinates = [longitude, latitude];
    await provider.save();

    res.json({ message: "Location updated successfully" });
  } catch (error) {
    console.error("Update location error:", error);
    res.status(500).json({ message: "Failed to update location" });
  }
});

// Search providers by location (for customers)
router.get("/search/nearby", async (req, res) => {
  try {
    const { longitude, latitude, maxDistance = 50, category } = req.query;

    if (!longitude || !latitude) {
      return res.status(400).json({ message: "Longitude and latitude are required" });
    }

    const filter: any = {
      available: true,
      location: {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [parseFloat(longitude as string), parseFloat(latitude as string)]
          },
          $maxDistance: parseFloat(maxDistance as string) * 1000 // Convert km to meters
        }
      }
    };

    if (category) filter.category = category;

    const providers = await ProviderModel.find(filter)
      .populate('userId', 'name email')
      .sort({ trustScore: -1, rating: -1 })
      .limit(50);

    res.json(providers);
  } catch (error) {
    console.error("Search nearby providers error:", error);
    res.status(500).json({ message: "Failed to search nearby providers" });
  }
});

// Admin: Update verification status
router.put("/:id/verify", verifyJwt, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    const { verificationStatus, verificationNotes } = req.body;

    const provider = await ProviderModel.findById(req.params.id);

    if (!provider) {
      return res.status(404).json({ message: "Provider not found" });
    }

    provider.verificationStatus = verificationStatus;
    if (verificationNotes) {
      provider.verificationNotes = verificationNotes;
    }

    await provider.save();

    res.json({ message: "Verification status updated successfully" });
  } catch (error) {
    console.error("Update verification status error:", error);
    res.status(500).json({ message: "Failed to update verification status" });
  }
});

// Admin: Get verification queue
router.get("/admin/verification-queue", verifyJwt, async (req, res) => {
  try {
    // Check if user is admin
    if (req.user.role !== 'admin') {
      return res.status(403).json({ message: "Admin access required" });
    }

    const providers = await ProviderModel.find({ verificationStatus: "pending" })
      .populate('userId', 'name email')
      .sort({ trustScore: -1, createdAt: 1 });

    res.json(providers);
  } catch (error) {
    console.error("Get verification queue error:", error);
    res.status(500).json({ message: "Failed to get verification queue" });
  }
});

export default router;


