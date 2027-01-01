const express = require("express");
const router = express.Router();
const auth = require("../middlewares/auth");
const Request = require("../models/Request");
const Conversation = require("../models/Conversation");
const { createNotification } = require("../services/notificationService");
const cloudinary = require("../config/cloudinary");
const fetch = require("node-fetch");
const User = require("../models/User");
const buildCoach = require("../services/buildCoach");
const upload = require("../middlewares/uploadCloudinary");

// 🔒 Fonction de détection avancée
const containsContactInfo = (text) => {
  if (!text) return false;

  // Email classique + variantes simples (ex: test(at)gmail.com)
  const emailRegex =
    /\b[A-Z0-9._%+-]+(@|\(at\)|\[at\]|\sat\s)[A-Z0-9.-]+(\.|\(dot\)|\[dot\]|\sdot\s)[A-Z]{2,}\b/i;

  // Numéro FR + international + formats variés
  const phoneRegex =
    /(\+?\d{1,3}[\s.-]?)?(\(?\d{1,3}\)?[\s.-]?)?(\d[\s.-]?){6,}/;

  return emailRegex.test(text) || phoneRegex.test(text);
};

const calculateDistanceKm = (point1, point2) => {
  if (!point1 || !point2) return null;

  const toRadians = (degrees) => (degrees * Math.PI) / 180;

  const lat1 = Number(point1.latitude);
  const lon1 = Number(point1.longitude);
  const lat2 = Number(point2.latitude);
  const lon2 = Number(point2.longitude);

  if (
    !Number.isFinite(lat1) ||
    !Number.isFinite(lon1) ||
    !Number.isFinite(lat2) ||
    !Number.isFinite(lon2)
  ) {
    return null;
  }

  const earthRadius = 6371;

  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);

  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) ** 2;

  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

  return Math.round(earthRadius * c * 10) / 10;
};

const parseLocationCoordinates = (value) => {
  if (value === undefined) return undefined;

  let coordinates = value;

  if (typeof coordinates === "string") {
    if (!coordinates.trim()) {
      throw new Error("Coordonnées géographiques invalides");
    }

    coordinates = JSON.parse(coordinates);
  }

  if (coordinates === null) return null;

  if (
    !coordinates ||
    typeof coordinates !== "object" ||
    coordinates.latitude === undefined ||
    coordinates.latitude === null ||
    coordinates.latitude === "" ||
    coordinates.longitude === undefined ||
    coordinates.longitude === null ||
    coordinates.longitude === ""
  ) {
    throw new Error("Coordonnées géographiques invalides");
  }

  const latitude = Number(coordinates.latitude);
  const longitude = Number(coordinates.longitude);

  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("Coordonnées géographiques invalides");
  }

  return { latitude, longitude };
};

// =======================
// 🔹 GET demandes du client connecté
// =======================
router.get("/client", auth, async (req, res) => {
  try {
    if (!req.user || req.user.role !== "client") {
      return res.status(403).json({ error: "Accès réservé aux clients" });
    }

    const requests = await Request.find({ client: req.user.id })
      .populate("client", "name profileImage")
      .populate("assignedPros.pro", "name profileImage")
      .sort({ createdAt: -1 });

    const conversations = await Conversation.find({ client: req.user.id });

    const clientId = req.user.id.toString();

const formatted = requests.map((r) => {
  const requestId = r._id.toString();

  // Toutes les conversations liées à cette demande
  const convs = conversations.filter(
  (c) => c.request?.toString() === requestId
);

  // Messages non lus envoyés par les professionnels
  const unreadMessages = convs.reduce((total, conv) => {
    const unreadInConversation = (conv.messages || []).filter((msg) => {
      const senderId = msg.from?._id
        ? msg.from._id.toString()
        : msg.from?.toString();

      const readBy = (msg.readBy || []).map((id) =>
        id.toString()
      );

      return senderId !== clientId && !readBy.includes(clientId);
    }).length;

    return total + unreadInConversation;
  }, 0);

  // Offres classiques envoyées via POST /requests/:id/offer
  const pendingRequestOffers = (r.offers || []).filter(
    (offer) => offer.accepted !== true
  );

  // Propositions d'accord envoyées dans les conversations
   const pendingConversationDeals = convs.filter((conv) => {
    if (
      conv.dealProposedByPro !== true ||
      conv.dealAcceptedByClient === true
    ) {
      return false;
    }

    // Pas encore consultée, ou proposition plus récente que la lecture
    return (
      !conv.lastReadByClient ||
      (
        conv.lastProUpdateAt &&
        new Date(conv.lastProUpdateAt).getTime() >
          new Date(conv.lastReadByClient).getTime()
      )
    );
  });

  const pendingOffers =
    pendingRequestOffers.length + pendingConversationDeals.length;

  // Mise à jour du professionnel qui n'a pas encore été consultée
  const hasUnreadUpdate = convs.some((conv) => {
    if (!conv.lastProUpdateAt) return false;

    return (
      !conv.lastReadByClient ||
      new Date(conv.lastProUpdateAt).getTime() >
        new Date(conv.lastReadByClient).getTime()
    );
  });

  // Type de nouveauté à afficher sur la carte
  let unreadType = null;

  if (pendingOffers > 0) {
    unreadType = "deal";
  } else if (unreadMessages > 0) {
    unreadType = "message";
  } else if (hasUnreadUpdate) {
    unreadType = "update";
  }

  const hasUnread = Boolean(unreadType);

  // Statistiques existantes
  const messageCount = convs.reduce(
    (total, conv) => total + (conv.messages?.length || 0),
    0
  );

  const lastInteraction = convs.length
    ? convs
        .map((c) => c.updatedAt)
        .filter(Boolean)
        .sort(
          (a, b) => new Date(b).getTime() - new Date(a).getTime()
        )[0] || null
    : null;

  // Analyse utilisée par le coach
  const analysis = {
    noPhoto: !r.images || r.images.length === 0,

    shortDescription:
      !r.description || r.description.trim().length < 40,

    noBudget: !r.budget || Number(r.budget) <= 0,

    manyViewsNoMessages:
      r.views >= 8 && messageCount === 0,

    hasPendingOffer: pendingOffers > 0,

    oldOpenRequest:
      r.status === "open" &&
      Date.now() - new Date(r.createdAt).getTime() >
        1000 * 60 * 60 * 24 * 10,

    firstCompletedRequest:
      r.status === "completed" && !r.ratingGiven,
  };

  const stats = {
    conversations: convs.length,
    messages: messageCount,
    unreadMessages,
    pendingOffers,
    lastInteraction,
    views: r.views,
    photos: r.images?.length || 0,

    ageInDays: Math.floor(
      (Date.now() - new Date(r.createdAt).getTime()) /
        (1000 * 60 * 60 * 24)
    ),
  };

  return {
    ...r.toObject(),
    hasUnread,
    unreadType,
    stats,
    analysis,
  };
});

    const currentUser = await User.findById(req.user.id);

const coach = buildCoach(formatted);

res.json({
  requests: formatted,
  coach,
  user: {
    name: currentUser?.name || "",
    avatar: currentUser?.profileImage?.url || null
  }
});
  } catch (err) {
    console.error("GET /requests/client error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// =======================
// 🔹 GET demandes pour pros
// =======================
router.get("/pro", auth, async (req, res) => {
  try {
    const proId = req.user.id || req.user._id;
    const proIdString = proId.toString();

    const user = await User.findById(proId);

    // Rayon de recherche facultatif, transmis par le frontend
const radiusKm =
  req.query.radiusKm !== undefined
    ? Number(req.query.radiusKm)
    : null;

if (
  radiusKm !== null &&
  (!Number.isFinite(radiusKm) || radiusKm <= 0 || radiusKm > 500)
) {
  return res.status(400).json({
    message: "Rayon de recherche invalide",
  });
}

    if (!user) {
      return res.status(404).json({
        message: "Utilisateur introuvable",
      });
    }

    if (
  radiusKm !== null &&
  (
    !user.locationCoordinates ||
    !Number.isFinite(user.locationCoordinates.latitude) ||
    !Number.isFinite(user.locationCoordinates.longitude)
  )
) {
  return res.status(400).json({
    message: "Veuillez renseigner votre localisation pour utiliser le filtre par distance.",
  });
}

    const requests = await Request.find({
      $or: [
        { status: "open" },
        { status: "in_progress" },
        {
          status: "completed",
          assignedPros: {
            $elemMatch: {
              pro: proId,
              status: "completed",
            },
          },
        },
      ],
    });

    // Seulement les conversations de ce pro
    const conversations = await Conversation.find({
      pro: proId,
    });

    // Regrouper les conversations par demande
    const conversationsByRequest = new Map();

    for (const conv of conversations) {
      if (!conv.request) continue;

const requestId = conv.request.toString();

      if (!conversationsByRequest.has(requestId)) {
        conversationsByRequest.set(requestId, []);
      }

      conversationsByRequest.get(requestId).push(conv);
    }

    const requestsWithUnread = requests.map((r) => {
      const requestId = r._id.toString();

      const distanceKm = calculateDistanceKm(
  user.locationCoordinates,
  r.locationCoordinates
);

      const requestConversations =
        conversationsByRequest.get(requestId) || [];

      let unreadType = null;

      // Vérifier toutes les conversations de CE pro
      for (const conv of requestConversations) {
  const hasUnreadMessage = (conv.messages || []).some((msg) => {
    const senderId = msg.from?._id
      ? msg.from._id.toString()
      : msg.from?.toString();

    const readBy = (msg.readBy || []).map((id) =>
      id.toString()
    );

    return (
      senderId !== proIdString &&
      !readBy.includes(proIdString)
    );
  });

  const hasUnreadUpdate = Boolean(
    conv.lastClientUpdateAt &&
      (!conv.lastReadByPro ||
        new Date(conv.lastClientUpdateAt).getTime() >
          new Date(conv.lastReadByPro).getTime())
  );

  const hasPendingDeal =
    conv.dealProposedByClient === true &&
    conv.dealAcceptedByPro !== true;

  if (hasUnreadMessage) {
    unreadType = "message";
  } else if (hasUnreadUpdate && hasPendingDeal) {
    unreadType = "deal";
  } else if (hasUnreadUpdate) {
    unreadType = "update";
  } else if (hasPendingDeal) {
    unreadType = "deal";
  }

  if (unreadType === "deal") break;
}

      const myAssignment = r.assignedPros?.find(
        (ap) => ap.pro.toString() === proIdString
      );

      return {
        _id: r._id,
        title: r.title,
        category: r.category,
        location: r.location,
        distanceKm,
        budget: r.budget,
        views: r.views,
        status: r.status,
        hasUnread: Boolean(unreadType),
        unreadType,
        createdAt: r.createdAt,
        images: r.images || [],
        bumpedAt: r.bumpedAt || r.createdAt,
        assignedPros:
          r.assignedPros?.map((ap) => ({
            pro: ap.pro.toString(),
            status: ap.status,
            agreedAt: ap.agreedAt,
            cancelledAt: ap.cancelledAt,
            completedAt: ap.completedAt,
            reviewByClient: ap.reviewByClient,
            reviewByPro: ap.reviewByPro,
          })) || [],
        myAssignmentStatus: myAssignment?.status || null,
      };
    });

    const filteredRequests =
  radiusKm === null
    ? requestsWithUnread
    : requestsWithUnread.filter(
        request =>
          request.myAssignmentStatus !== null ||
          (
            request.distanceKm !== null &&
            request.distanceKm <= radiusKm
          )
      );

    res.json({
      requests: filteredRequests,
      skills: user.skills || [],
    });
  } catch (err) {
    console.error("GET /requests/pro error:", err);

    res.status(500).json({
      message: "Erreur serveur",
    });
  }
});

// =======================
// 🔹 GET détail d’une demande + conversations
// =======================
router.get("/:id", auth, async (req, res) => {
  try {
    let request = await Request.findById(req.params.id)
  .populate("client", "name profileImage")
  .populate("assignedPros.pro", "name profileImage");

if (!request) return res.status(404).json({ error: "Demande introuvable" });

// ✅ incrément propre (pas client)
const isPro = req.user.role === "pro";

const alreadyViewed =
  request.viewedBy?.some(
    id => id.toString() === req.user.id.toString()
  ) || false;

if (isPro && !alreadyViewed) {
  request = await Request.findByIdAndUpdate(
    req.params.id,
    {
      $inc: { views: 1 },
      $addToSet: { viewedBy: req.user.id }
    },
    { returnDocument: "after" }
  )
    .populate("client", "name profileImage")
    .populate("assignedPros.pro", "name profileImage");
}

    if (req.user.role === "client") {
  let conversations = await Conversation.find({
    request: req.params.id,
    client: req.user.id,
  })
    .populate("pro", "name profileImage")
    .populate("messages.from", "name profileImage")
    .sort({ updatedAt: -1 });

  // 🔹 Supprimer les conversations orphelines
  conversations = conversations.filter(c => c.pro);

  // ⚠️ Ne pas marquer les conversations comme lues ici.
  // Elles seront marquées comme lues individuellement à leur ouverture.

  return res.json({
    ...request.toObject(),
    conversations,
  });
}

    if (req.user.role === "pro") {
  const conversation = await Conversation.findOne({
    request: req.params.id,
    pro: req.user.id
  })
    .populate("client", "name profileImage")
    .populate("messages.from", "name profileImage");

  if (conversation) {
    await Conversation.updateOne(
      { _id: conversation._id },
      {
        $set: {
          lastInteractionBy: req.user.id,
        }
      }
    );

    await Conversation.updateOne(
      { _id: conversation._id },
      {
        $set: {
      lastReadByPro: new Date()
    },
        $addToSet: {
          "messages.$[msg].readBy": req.user.id
        }
      },
      {
        arrayFilters: [
          { "msg.readBy": { $ne: req.user.id } }
        ]
      }
    );
  }

  return res.json({ ...request.toObject(), conversation: conversation || null });
}

  } catch (err) {
    console.error("GET /requests/:id error:", err);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// 🔹 POST création d’une demande (client)
// =======================
router.post("/", auth, upload.uploadImages, async (req, res) => {
  const startedAt = Date.now();

  console.log("🟢 REQUEST_CREATE_START", {
    userId: req.user?.id,
    role: req.user?.role,
    contentType: req.headers["content-type"],
  });

  try {
    if (!req.user || req.user.role !== "client") {
      return res.status(403).json({
        error: "Seulement clients",
      });
    }

    console.log("📦 REQUEST_BODY_RECEIVED", {
      userId: req.user.id,
      title: req.body?.title,
      category: req.body?.category,
      location: req.body?.location,
      filesCount: req.files?.length || 0,
    });

    const {
      title,
      description,
      category,
      location,
      budget,
      locationCoordinates,
    } = req.body;

    const newRequest = new Request({
      client: req.user.id,
      title,
      description,
      category,
      location,
      locationCoordinates: parseLocationCoordinates(locationCoordinates),
      budget,
      images: [],
      offers: [],
      messages: [],
      clientValidated: false,
      proValidated: false,
      bumpedAt: new Date(),
    });

    if (req.files?.length) {
      for (const file of req.files) {
        newRequest.images.push({
          url: file.path,
          public_id: file.filename,
        });
      }
    }

    console.log("💾 REQUEST_MONGO_SAVE_START");

    await newRequest.save();

    console.log("✅ REQUEST_MONGO_SAVE_SUCCESS", {
      requestId: newRequest._id.toString(),
      durationMs: Date.now() - startedAt,
    });

    // On prépare la réponse immédiatement.
    const responseData = newRequest.toObject();

    // On lance les notifications en arrière-plan.
    // Elles ne bloquent plus la réponse envoyée au client.
    setImmediate(async () => {
      try {
        console.log("🔔 REQUEST_BACKGROUND_NOTIFICATIONS_START", {
          requestId: newRequest._id.toString(),
          category,
        });

        const pros = await User.find(
          category === "Divers"
            ? {
                role: "pro",
                expoPushToken: { $exists: true, $ne: "" },
              }
            : {
                role: "pro",
                skills: category,
                expoPushToken: { $exists: true, $ne: "" },
              }
        ).select("_id expoPushToken");

        console.log("🔔 REQUEST_PROS_FOUND", {
          requestId: newRequest._id.toString(),
          count: pros.length,
        });

        // Les notifications sont traitées après la réponse HTTP.
        for (const pro of pros) {
          try {
            await createNotification({
              userId: pro._id,
              type: "request",
              requestId: newRequest._id,
            });
          } catch (notificationError) {
            console.error("⚠️ REQUEST_NOTIFICATION_ERROR", {
              requestId: newRequest._id.toString(),
              proId: pro._id.toString(),
              message: notificationError.message,
            });
          }
        }

        console.log("✅ REQUEST_BACKGROUND_NOTIFICATIONS_FINISHED", {
          requestId: newRequest._id.toString(),
        });
      } catch (notificationError) {
        console.error("⚠️ REQUEST_NOTIFICATION_SYSTEM_ERROR", {
          requestId: newRequest._id.toString(),
          message: notificationError.message,
          stack: notificationError.stack,
        });
      }
    });

    console.log("🚀 REQUEST_CREATE_RESPONSE", {
      requestId: newRequest._id.toString(),
      durationMs: Date.now() - startedAt,
    });

    return res.status(201).json(responseData);

  } catch (err) {
    console.error("💥 REQUEST_CREATE_ERROR", {
      userId: req.user?.id,
      message: err.message,
      stack: err.stack,
      durationMs: Date.now() - startedAt,
    });

    if (
      err.message === "Coordonnées géographiques invalides" ||
      err instanceof SyntaxError
    ) {
      return res.status(400).json({
        error: "Coordonnées géographiques invalides",
      });
    }

    return res.status(500).json({
      error: "Erreur serveur",
    });
  }
});

//MODIFICAION D'UNE DEMANDE
router.put("/:id", auth, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);

    if (!request)
      return res.status(404).json({ error: "Introuvable" });

    if (request.client.toString() !== req.user.id)
      return res.status(403).json({ error: "Non autorisé" });

    const {
      title,
      description,
      category,
      location,
      budget,
      locationCoordinates
    } = req.body;

    request.title = title;
    request.description = description;
    request.category = category;
    request.location = location;
    request.budget = budget;

  if (locationCoordinates !== undefined) {
  request.locationCoordinates =
    parseLocationCoordinates(locationCoordinates);
}

request.bumpedAt = new Date();

    await request.save();

    res.json(request);

  } catch (err) {
    if (err.message === "Coordonnées géographiques invalides" ||
    err instanceof SyntaxError) {
  return res.status(400).json({
    error: "Coordonnées géographiques invalides",
  });
}
    console.error("PUT /requests/:id", err);
    res.status(500).json({ error: err.message });
  }
});


// MODIFICATIONS IMAGES
router.post("/:id/images", auth, upload.uploadImages, async (req, res) => {
  try {

    const request = await Request.findById(req.params.id);

    if (!request) {
      return res.status(404).json({ error: "Demande introuvable" });
    }

    // 🔹 Vérifie que c'est le client propriétaire
    if (request.client.toString() !== req.user.id) {
      return res.status(403).json({ error: "Non autorisé" });
    }

    if (!req.files?.length) {
      return res.status(400).json({ error: "Aucune image envoyée" });
    }

    for (const file of req.files) {

  request.images.push({
    url: file.path,
    public_id: file.filename
  });

}

// Une nouvelle photo fait remonter l'annonce
request.bumpedAt = new Date();

    await request.save();

    const updated = await Request.findById(req.params.id)
  .populate("client", "name profileImage");

    res.json(updated);

  } catch (err) {
    console.error("POST /requests/:id/images error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

//DELETE UNE IMAGE
router.delete("/:id/images/:imageId", auth, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "Demande introuvable" });

    if (request.client.toString() !== req.user.id)
      return res.status(403).json({ error: "Non autorisé" });

    const image = request.images.find(img => img._id.toString() === req.params.imageId);
    if (!image) return res.status(404).json({ error: "Image introuvable" });

    if (image.public_id) {
      await cloudinary.uploader.destroy(image.public_id);
    }

    request.images = request.images.filter(img => img._id.toString() !== req.params.imageId);
    await request.save();

    res.json({ images: request.images });
  } catch (err) {
    console.error("DELETE /requests/:id/images error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

// =======================
// 🔹 DELETE une demande (client)
// =======================
router.delete("/:id", auth, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "Demande introuvable" });
    if (request.client.toString() !== req.user.id) return res.status(403).json({ error: "Non autorisé" });

    await request.deleteOne();
    res.json({ message: "Demande supprimée" });
  } catch (err) {
    console.error("DELETE /requests/:id error:", err);
    res.status(500).json({ error: err.message });
  }
});

//MESSAGES COTE PRO

router.post("/:id/message", auth, async (req, res) => {
  try {
    const { content, proId } = req.body;

    // 🔹 Vérification message vide
    if (!content || !content.trim()) {
      return res.status(400).json({ error: "Message vide" });
    }

    // 🔒 Blocage coordonnées
    if (containsContactInfo(content)) {
      return res.status(400).json({
        error:
          "🔒 Validez un accord afin de pouvoir partager vos coordonnées"
      });
    }

    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: "Demande introuvable" });
    }

    let conversation;

    if (req.user.role === "pro") {
      conversation = await Conversation.findOne({
        request: request._id,
        pro: req.user.id,
      });

      if (!conversation) {
        conversation = new Conversation({
          request: request._id,
          client: request.client,
          pro: req.user.id,
          messages: [],
        });
      }

      conversation.lastReadByPro = new Date();

    } else if (req.user.role === "client") {
      if (!proId) {
        return res.status(400).json({ error: "proId requis côté client" });
      }

      conversation = await Conversation.findOne({
        request: request._id,
        pro: proId,
        client: req.user.id,
      });

      if (!conversation) {
        conversation = new Conversation({
          request: request._id,
          client: req.user.id,
          pro: proId,
          messages: [],
        });
      }

      conversation.lastReadByClient = new Date();
    }

    // 🔹 Ajout message
    conversation.messages.push({
      from: req.user.id,
      content,
      readBy: [req.user.id],
      createdAt: new Date(),
    });

    // 🔹 Updates activité
    conversation.lastInteractionBy = req.user.id;
    conversation.lastInteractionAt = new Date();

    if (req.user.role === "client") {
      conversation.lastClientUpdateAt = new Date();
    }

    if (req.user.role === "pro") {
      conversation.lastProUpdateAt = new Date();
    }

    await conversation.save();
    await conversation.populate("messages.from", "name profileImage");

    const receiverId =
      req.user.role === "pro"
        ? conversation.client
        : conversation.pro;

    await createNotification({
      userId: receiverId,
      type: "message",
      requestId: request._id,
      conversationId: conversation._id,
      senderId: req.user.id
    });

    res.json(conversation);

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// 🔹 POST offre (pro)
// =======================
router.post("/:id/offer", auth, async (req, res) => {
  try {
    if (!req.user || req.user.role !== "pro") return res.status(403).json({ error: "Seulement pour les pros" });

    const { price, proposedDate, message } = req.body;
    const request = await Request.findById(req.params.id);
if (!request || request.status === "completed") {
  return res.status(400).json({ error: "Demande invalide" });
}
    const alreadyOffered = request.offers?.find(o => o.pro.toString() === req.user.id);
    if (alreadyOffered) return res.status(400).json({ error: "Offre déjà envoyée" });

    const alreadyActive = request.assignedPros?.some(
  ap => ap.pro.toString() === req.user.id && ap.status === "active"
);

if (alreadyActive) {
  return res.status(400).json({ error: "Vous avez déjà un accord actif sur cette demande" });
}

    request.offers.push({ pro: req.user.id, price, proposedDate, message });
    await request.save();

    await createNotification({
      userId: request.client,
      type: "deal",
      content: "Un professionnel a envoyé une offre",
      requestId: request._id,
    });

    res.json({ message: "Offre envoyée" });
  } catch (err) {
    console.error("POST /requests/:id/offer error:", err);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// 🔹 POST accepter une offre (client)
// =======================
router.post("/:id/accept/:offerId", auth, async (req, res) => {
  try {
    if (!req.user || req.user.role !== "client") {
      return res.status(403).json({ error: "Seulement pour les clients" });
    }

    const request = await Request.findById(req.params.id);
    if (!request) return res.status(404).json({ error: "Demande introuvable" });

    const offer = request.offers.id(req.params.offerId);
    if (!offer) return res.status(404).json({ error: "Offre introuvable" });

    if (request.status === "completed") {
      return res.status(400).json({ error: "La mission est déjà terminée" });
    }

    offer.accepted = true;

    const alreadyAssigned = request.assignedPros.find(
      ap => ap.pro.toString() === offer.pro.toString() && ap.status === "active"
    );

    if (!alreadyAssigned) {
      request.assignedPros.push({
        pro: offer.pro,
        status: "active",
        acceptedOffer: offer.toObject(),
        agreedAt: new Date(),
        reviewByClient: false,
        reviewByPro: false,
      });
    }

    request.status = "in_progress";

    await request.save();

    let conversation = await Conversation.findOne({
      request: request._id,
      client: request.client,
      pro: offer.pro
    });

    if (!conversation) {
      conversation = new Conversation({
        request: request._id,
        client: request.client,
        pro: offer.pro,
        messages: []
      });

      conversation.lastInteractionBy = req.user.id;
conversation.lastInteractionAt = new Date();

      await conversation.save();
    }

    await createNotification({
      userId: offer.pro,
      type: "offer_accepted",
      requestId: request._id,
    });

    res.json({ message: "Offre acceptée", assignedPros: request.assignedPros });
  } catch (err) {
    console.error("POST /requests/:id/accept/:offerId error:", err);
    res.status(500).json({ error: err.message });
  }
});

// =======================
// 🔹 Obtenir les coordonnées pour une demande
// =======================
router.get("/:id/contact", auth, async (req, res) => {
  try {
    const { proId } = req.query;

    const request = await Request.findById(req.params.id)
      .populate("client", "email phone name")
      .populate("assignedPros.pro", "email phone name");

    if (!request) return res.status(404).json({ error: "Demande introuvable" });

    let conversationProId;

    if (req.user.role === "client") {
      if (!proId) {
        return res.status(400).json({ error: "proId requis côté client" });
      }
      conversationProId = proId;
    } else if (req.user.role === "pro") {
      conversationProId = req.user.id;
    }

    const conversation = await Conversation.findOne({
      request: request._id,
      client: request.client,
      pro: conversationProId,
    })
      .populate("client", "name email phone")
      .populate("pro", "name email phone");

    if (!conversation) {
      return res.status(404).json({ error: "Conversation introuvable" });
    }

    const dealAccepted =
      (conversation.dealProposedByClient && conversation.dealAcceptedByPro) ||
      (conversation.dealProposedByPro && conversation.dealAcceptedByClient);

    if (!dealAccepted) {
      return res.status(403).json({ error: "Le deal n'a pas encore été accepté par les deux parties" });
    }

    const otherUser = req.user.role === "client"
      ? conversation.pro
      : conversation.client;

    res.json({ phone: otherUser.phone, email: otherUser.email });
  } catch (err) {
    console.error("GET /requests/:id/contact error:", err);
    res.status(500).json({ error: "Erreur serveur" });
  }
});

router.post("/:id/review-complete", auth, async (req, res) => {
  try {
    const { proId } = req.body;

    if (!proId) {
      return res.status(400).json({ error: "proId requis" });
    }

    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: "Demande introuvable" });
    }

    const assignment = request.assignedPros.find(
      ap => ap.pro.toString() === proId.toString()
    );

    if (!assignment) {
      return res.status(404).json({ error: "Aucune relation trouvée avec ce pro" });
    }

    if (req.user.role !== "client") {
  return res.status(403).json({
    error: "Seul le client peut clôturer une mission",
  });
}

if (request.client.toString() !== req.user.id.toString()) {
  return res.status(403).json({
    error: "Non autorisé",
  });
}

assignment.reviewByClient = true;

// ✅ clôture immédiate
request.status = "completed";

request.assignedPros.forEach(ap => {
  if (ap.pro.toString() === proId.toString()) {
    ap.status = "completed";
    ap.completedAt = new Date();
  } else if (ap.status === "active") {
    ap.status = "cancelled";
    ap.cancelledAt = new Date();
  }
});

    await request.save();

    const conversation = await Conversation.findOne({
  request: request._id,
  pro: proId,
  client: request.client,
});

if (conversation) {
  conversation.lastInteractionBy = req.user.id;
  conversation.lastInteractionAt = new Date();
  conversation.lastReviewAt = new Date();
  await conversation.save();
}

    return res.json({
      message: "Statut de notation mis à jour",
      status: request.status,
      assignment,
      assignedPros: request.assignedPros,
    });
  } catch (err) {
    console.error("POST /requests/:id/review-complete error:", err);
    return res.status(500).json({ error: err.message });
  }
});

//PROPOSER UN ACCORD DIRECTEMENT SANS MESSAGE
router.post("/:id/propose-deal", auth, async (req, res) => {
  try {
    const request = await Request.findById(req.params.id);
    if (!request) {
      return res.status(404).json({ error: "Demande introuvable" });
    }

    let conversation;

    if (req.user.role === "pro") {
      conversation = await Conversation.findOne({
        request: request._id,
        pro: req.user.id,
        client: request.client,
      });

      if (!conversation) {
        conversation = new Conversation({
          request: request._id,
          client: request.client,
          pro: req.user.id,
          messages: [],
        });
      }

      conversation.dealProposedByPro = true;
conversation.lastInteractionAt = new Date();
conversation.lastInteractionBy = req.user.id;
conversation.lastProUpdateAt = new Date();

      await conversation.save();

      await createNotification({
        userId: request.client,
        type: "deal",
        content: "Le pro propose un deal",
        requestId: request._id,
        conversationId: conversation._id,
      });

      return res.json({
        message: "Proposition envoyée au client",
        conversation,
      });
    }

    if (req.user.role === "client") {
      const { proId } = req.body;

      if (!proId) {
        return res.status(400).json({ error: "proId requis côté client" });
      }

      conversation = await Conversation.findOne({
        request: request._id,
        pro: proId,
        client: req.user.id,
      });

      if (!conversation) {
        conversation = new Conversation({
          request: request._id,
          client: req.user.id,
          pro: proId,
          messages: [],
        });
      }

      conversation.dealProposedByClient = true;
      conversation.lastInteractionAt = new Date();
      conversation.lastInteractionBy = req.user.id;
      conversation.lastClientUpdateAt = new Date();

      await conversation.save();

      await createNotification({
        userId: proId,
        type: "deal",
        content: "Le client propose un deal",
        requestId: request._id,
        conversationId: conversation._id,
      });

      return res.json({
        message: "Proposition envoyée au pro",
        conversation,
      });
    }

    return res.status(403).json({ error: "Non autorisé" });
  } catch (err) {
    console.error("POST /requests/:id/propose-deal error:", err);
    res.status(500).json({ error: err.message });
  }
});


module.exports = router;