import BackButton from '@/components/BackButton';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Linking,
  Modal,
  Platform,
  Animated as RNAnimated,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View
} from "react-native";
import Reanimated, {
  Easing,
  useAnimatedProps,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import Svg, { Rect } from "react-native-svg";
import fond from "../assets/convert_1.png";
import camera from "../assets/icons/cameraa.png";
import { useApi } from "../services/api";


const AnimatedRect = Reanimated.createAnimatedComponent(Rect);



type UserType = {
  _id: string;
  name: string;
  profileImage?: {
    url: string;
  };
};

type MessageImage = {
  url: string;
  public_id?: string;
};

type MessageType = {
  from: UserType;
  content: string;
  images?: MessageImage[];
  createdAt: string;
  readBy: string[];
  sending?: boolean;
  tempId?: string;
};

type ConversationType = {
  _id: string;
  request: string;
  messages: MessageType[];
  pro?: UserType;
  client?: UserType;
  dealProposedByClient?: boolean;
  dealProposedByPro?: boolean;
  dealAcceptedByClient?: boolean;
  dealAcceptedByPro?: boolean;
};

type AssignedPro = {
  pro: string | { _id: string; name?: string; profileImage?: { url?: string } };
  reviewByClient?: boolean;
  reviewByPro?: boolean;
  status?: "active" | "completed" | "cancelled";
  completedAt?: string;
  cancelledAt?: string;
};

type RequestType = {
  _id: string; clientValidated: boolean;
  proValidated: boolean;
  status: string;
  reviewByClient?: boolean;
  reviewByPro?: boolean;
  assignedPros?: AssignedPro[];
};

export default function Conversation() {
  const { apiFetch } = useApi();
  const router = useRouter();
  const params = useLocalSearchParams();
  const conversationId = params.id as string;

  const [conversation, setConversation] = useState<ConversationType | null>(null);
  const [request, setRequest] = useState<RequestType | null>(null);
  const [message, setMessage] = useState("");
  const [currentUserId, setCurrentUserId] = useState("");
  const [loading, setLoading] = useState(true);
  const [contact, setContact] = useState<{ phone?: string; email?: string } | null>(null);
  const [reviewImages, setReviewImages] = useState<any[]>([]);

  const [reviewModal, setReviewModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");

  const [selectedImages, setSelectedImages] = useState<any[]>([]);
const [sendingImages, setSendingImages] = useState(false);

const reviewScale = useRef(new RNAnimated.Value(1)).current;

  const scrollRef = useRef<ScrollViewType>(null);

  const scaleAnim = useRef(new RNAnimated.Value(1)).current;

  const onPressIn = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    RNAnimated.spring(scaleAnim, {
      toValue: 1.3,
      useNativeDriver: true,
      friction: 4,
      tension: 100,
    }).start();
  };

  const onPressOut = () => {
    RNAnimated.spring(scaleAnim, {
      toValue: 1, // Retour à la taille normale
      useNativeDriver: true,
      friction: 4,
      tension: 100,
    }).start();
  };

  const glowProgress = useSharedValue(0);
  
  useEffect(() => {
    glowProgress.value = withRepeat(
      withTiming(1, {
        duration: 1800,
        easing: Easing.linear,
      }),
      -1,
      false
    );
  }, []);
  
  const glowAnimatedProps = useAnimatedProps(() => {
    return {
      strokeDashoffset: glowProgress.value * 500,
    };
  });


  // Charger utilisateur
  useEffect(() => {
    const loadUser = async () => {
      const me = await apiFetch("/users/me");
      setCurrentUserId(me._id);
    };
    loadUser();
  }, []);

  // Charger conversation et request
  const loadConversation = async () => {
    if (!conversationId) return;
    try {
      const data: ConversationType = await apiFetch(`/conversations/${conversationId}`);
      setConversation(data);

      if (data.request) {
        const req: RequestType = await apiFetch(`/requests/${data.request}`);
        setRequest(req);
      }
    } catch (err) {
      console.log(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadConversation();
  }, [conversationId]);

  useEffect(() => {
    const markAsRead = async () => {
      if (!conversation?._id) return;

      try {
        await apiFetch(`/conversations/${conversation._id}/mark-read`, {
          method: "POST",
        });

        console.log("Messages marqués comme lus");
      } catch (err) {
        console.log("Erreur mark as read:", err);
      }
    };

    markAsRead();
  }, [conversation?._id]);


  const getDateKey = (dateString: string) => {
  const date = new Date(dateString);

  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
};

const formatMessageDate = (dateString: string) => {
  const date = new Date(dateString);
  const today = new Date();
  const yesterday = new Date();

  yesterday.setDate(today.getDate() - 1);

  if (getDateKey(dateString) === getDateKey(today.toISOString())) {
    return "Aujourd'hui";
  }

  if (getDateKey(dateString) === getDateKey(yesterday.toISOString())) {
    return "Hier";
  }

  const sameYear = date.getFullYear() === today.getFullYear();

  return date.toLocaleDateString("fr-FR", {
    weekday: "long",
    day: "numeric",
    month: "long",
    ...(sameYear ? {} : { year: "numeric" }),
  });
};

  // Récupérer les coordonnées automatiquement après accord
  const isProViewing = conversation?.pro?._id === currentUserId;

const dealAccepted =
  (conversation?.dealProposedByPro && conversation?.dealAcceptedByClient) ||
  (conversation?.dealProposedByClient && conversation?.dealAcceptedByPro);

  useEffect(() => {
    if (dealAccepted && conversation?._id) {
      const fetchContact = async () => {
        try {
          const res = await apiFetch(`/conversations/${conversation._id}/contact`);
          setContact(res);
        } catch (err) {
          console.log("Erreur récupération contact:", err);
        }
      };
      fetchContact();
    }
  }, [dealAccepted, conversation?._id]);

  useEffect(() => {
    const animation = RNAnimated.loop(
      RNAnimated.sequence([
        RNAnimated.timing(reviewScale, {
          toValue: 1.06,
          duration: 500,
          useNativeDriver: true,
        }),
        RNAnimated.timing(reviewScale, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
      ])
    );

    animation.start();

    return () => {
      animation.stop();
    };
  }, []);

  // Envoyer message
  const sendMessage = async () => {
    if (!message.trim() || !conversation?._id) return;

    const text = message;

    setMessage("");

    const optimisticMessage: MessageType = {
      tempId: Date.now().toString(),
      from: {
        _id: currentUserId,
        name: "Moi",
      },
      content: text,
      createdAt: new Date().toISOString(),
      readBy: [currentUserId],
      sending: true,
    };

    // Affichage immédiat
    setConversation(prev => {
      if (!prev) return prev;

      return {
        ...prev,
        messages: [...prev.messages, optimisticMessage],
      };
    });

    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({ animated: true });
    });

    try {
      const res = await apiFetch(`/conversations/${conversation._id}/message`, {
        method: "POST",
        body: JSON.stringify({
          content: text,
        }),
      });

      setConversation(prev =>
        prev
          ? {
            ...prev,
            messages: res.messages,
          }
          : prev
      );

      requestAnimationFrame(() => {
        scrollRef.current?.scrollToEnd({ animated: true });
      });

    } catch (err) {

      // retire le faux message

      setConversation(prev => {
        if (!prev) return prev;

        return {
          ...prev,
          messages: prev.messages.filter(
            m => m.tempId !== optimisticMessage.tempId
          ),
        };
      });

      Alert.alert(
        "Erreur",
        err instanceof Error ? err.message : "Erreur inconnue"
      );
    }
  };


  const pickMessageImages = async () => {
  const permission =
    await ImagePicker.requestMediaLibraryPermissionsAsync();

  if (!permission.granted) {
    Alert.alert(
      "Permission refusée",
      "L'accès à vos photos est nécessaire pour envoyer une image."
    );
    return;
  }

  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ["images"],
    allowsMultipleSelection: true,
    quality: 0.8,
    base64: false,
    exif: false,
  });

  if (result.canceled) return;

  const newImages = result.assets.map((asset) => ({
    uri: asset.uri,
  }));

  setSelectedImages((prev) => {
    const merged = [...prev, ...newImages];

    return merged.filter(
      (img, index, self) =>
        index === self.findIndex((i) => i.uri === img.uri)
    );
  });
};

const removeSelectedImage = (index: number) => {
  setSelectedImages((prev) =>
    prev.filter((_, i) => i !== index)
  );
};


const sendImages = async () => {
  if (!conversation?._id || selectedImages.length === 0) {
    return;
  }

  try {
    setSendingImages(true);

    const formData = new FormData();

    for (let index = 0; index < selectedImages.length; index++) {
      const img = selectedImages[index];

      console.log("📸 IMAGE", {
        uri: img.uri,
      });

      // Transformer le fichier local en Blob
      const response = await fetch(img.uri);
      const blob = await response.blob();

      console.log("📦 BLOB", {
        type: blob.type,
        size: blob.size,
      });

      formData.append(
        "images",
        blob,
        `message_${Date.now()}_${index}.jpg`
      );
    }

    console.log("📤 ENVOI IMAGES", {
      conversationId: conversation._id,
      count: selectedImages.length,
    });

    const res = await apiFetch(
      `/conversations/${conversation._id}/images`,
      {
        method: "POST",
        body: formData,
      }
    );

    console.log("✅ PHOTOS ENVOYEES");

    if (res.messages) {
      setConversation((prev) =>
        prev
          ? {
              ...prev,
              messages: res.messages,
            }
          : prev
      );
    }

    setSelectedImages([]);

    requestAnimationFrame(() => {
      scrollRef.current?.scrollToEnd({
        animated: true,
      });
    });

  } catch (err: any) {
    console.error("❌ Erreur envoi photos:", err);

    Alert.alert(
      "Erreur",
      err?.message || "Impossible d'envoyer les photos"
    );
  } finally {
    setSendingImages(false);
  }
};

  // Voir profil pro
  const openProfile = () => {
    if (!conversation?.pro?._id) return;

    router.push({
      pathname: "/profile",
      params: {
        id: conversation.pro._id,
        conversationId: conversation._id
      }
    });
  };

  // Proposer accord
  const proposeDeal = async () => {
    if (!request?._id || !conversation?.pro?._id) return;

    try {
      await apiFetch(`/requests/${request._id}/propose-deal`, {
        method: "POST",
        body: JSON.stringify({ proId: conversation.pro._id }),
      });

      Alert.alert("Accord proposé", "En attente de validation par l'autre utilisateur");
      await loadConversation();
    } catch (err) {
      console.log(err);
      Alert.alert(
        "Erreur",
        err instanceof Error ? err.message : "Impossible de proposer l'accord"
      );
    }
  };

  // Accepter accord
  const acceptDeal = async () => {
    if (!conversation?._id) return;

    try {

      await apiFetch(
        `/conversations/${conversation._id}/accept-deal`,
        { method: "POST" }
      );

      Alert.alert("Accord accepté", "Vous avez accepté le deal");

      // 🔥 recharge tout
      await loadConversation();

    } catch (err) {
      const msg = err instanceof Error ? err.message : "Erreur serveur";
      Alert.alert("Erreur", msg);
    }
  };

  const openReviewModal = async () => {
    if (!conversation?.pro?._id || !request?._id) return;

    try {
      const res = await apiFetch(
        `/users/${conversation.pro._id}/my-review?requestId=${request._id}`
      );

      if (res.review) {
        setRating(res.review.score);
        setComment(res.review.comment || "");
        setReviewImages(res.review.photos || []);
      }

      setReviewModal(true);
    } catch (err) {
      console.log(err);
      setReviewModal(true);
    }
  };

  const submitReview = async () => {
    if (!conversation || !request || !conversation.pro?._id) return;

    try {
      const formData = new FormData();

      formData.append("score", String(rating));
      formData.append("comment", comment);
      formData.append("requestId", request._id);
      formData.append(
        "existingPhotos",
        JSON.stringify(
          reviewImages.filter(img => img.url) // 🔥 seulement les anciennes
        )
      );

      reviewImages.forEach((img, index) => {
        formData.append("photos", {
          uri: img.uri,
          name: `review_${index}.jpg`,
          type: "image/jpeg",
        } as any);
      });

      await apiFetch(`/users/${conversation.pro._id}/review`, {
        method: "POST",
        body: formData,
      });

      await apiFetch(`/requests/${request._id}/review-complete`, {
        method: "POST",
        body: JSON.stringify({
          proId: conversation.pro._id,
        }),
      });

      setReviewModal(false);

      setReviewImages([]);

      Alert.alert("Merci !", "Votre avis a été enregistré");
      await loadConversation();

    } catch (err) {
      Alert.alert("Erreur", err instanceof Error ? err.message : "Erreur");
    }
  };

  const pickReviewImages = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) return;

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.7,
    });

    if (!result.canceled) {
      setReviewImages(result.assets);
    }
  };

  if (loading) return <Text>Chargement...</Text>;
  if (!conversation) return <View style={{flex: 1, alignItems: "center", justifyContent: "center"}}>
    <BackButton />
    <Text style={{fontFamily: "Montt", color: "#1a5b4f", fontSize: 16}}>Conversation introuvable</Text>
    <Text style={{fontFamily: "Montt", color: "#1a5b4f", fontSize: 16}}>L'utilisateur a supprimé son compte</Text>
    </View>;


const dealProposedByMe = isProViewing
  ? conversation?.dealProposedByPro
  : conversation?.dealProposedByClient;

const dealProposedByOther = isProViewing
  ? conversation?.dealProposedByClient
  : conversation?.dealProposedByPro;

const displayedUser = isProViewing
  ? conversation.client
  : 
  conversation.pro;

  const getProId = (pro: string | { _id: string } | undefined) => {
    if (!pro) return "";
    return typeof pro === "string" ? pro : pro._id;
  };

  // Pour savoir si le client a déjà noté ce pro
  const currentProId = getProId(conversation?.pro);

  const currentAssignment =
    request?.assignedPros?.find(
      ap => getProId(ap.pro) === currentProId
    ) ?? null;

  const clientHasReviewed = currentAssignment?.reviewByClient ?? false;
const missionCompleted = clientHasReviewed;

  const clientProposed =
    !!conversation.dealProposedByClient && !conversation.dealAcceptedByClient;

  const proProposed =
    !!conversation.dealProposedByPro && !conversation.dealAcceptedByPro;

  const canReview =
    !!currentAssignment &&
    dealAccepted;



  return (

    <View style={{ flex: 1 }}>
      <Image source={fond} style={styles.backgroundImage} />
      <BackButton />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === "ios" ? "padding" : "height"}
      >
        {/* ACTIONS */}
        <ScrollView style={{ flexGrow: 1, paddingInline: 12 }} contentContainerStyle={{ paddingBottom: 40, paddingTop: 100 }}>
          <View style={styles.actions}>

            {!conversation?.dealProposedByClient &&
  !conversation?.dealProposedByPro &&
  !dealAccepted && (
               <View style={styles.glowButtonWrapper}>
              
                {/* Halo lumineux qui tourne */}
                <Svg
                pointerEvents="none"
                  width={190}
                  height={72}
                  style={styles.glowSvg}
                  viewBox="0 0 190 72"
              >
                {/* Halo diffus */}
                <Rect
                  x={3}
                  y={3}
                  width={184}
                  height={66}
                  rx={20}
                  ry={20}
                  fill="transparent"
                  stroke="#f2220b"
                  strokeWidth={6}
                  opacity={0.18}
                />
              
                {/* Liseret lumineux animé */}
                <AnimatedRect
                  x={2}
                  y={2}
                  width={184}
                  height={68}
                  rx={24}
                  ry={24}
                  fill="transparent"
                  stroke="#0a2850"
                  strokeWidth={3}
                  strokeLinecap="round"
                  strokeDasharray="55 500"
                  animatedProps={glowAnimatedProps}
                />
              </Svg>
              
                {/* Bouton réel */}
                <TouchableOpacity
                  onPress={proposeDeal}
                  style={
                    styles.dealButton}
                  accessible
                  accessibilityRole="button"
                  accessibilityLabel="Proposer un accord"
                  accessibilityHint="Envoyer une proposition d'accord au client"
                  accessibilityState={{
                    
                  }}
                >
                  <Text style={styles.dealButtonTitle}>
                    Proposer un accord
                  </Text>
              
                  
                    <Text style={styles.dealButtonSubtitle}>
                      Afin d'échanger vos coordonnées
                    </Text>
                  
                </TouchableOpacity>
              
              </View>
            )}

            {dealProposedByOther && !dealAccepted && (
              <TouchableOpacity style={styles.button}
               onPress={acceptDeal}
               accessible
                  accessibilityRole="button"
                  accessibilityLabel="Accepter l'accord"
                  accessibilityHint="Accepter l'accord avec l'artisan"
               >
                <RNAnimated.Text
                  style={{
                    color: "#fefefe",
                    fontFamily: "Mont",
                    transform: [{ scale: reviewScale }],
                    
                  }}
                >
                  <Text style={styles.buttonText}>Accepter accord</Text>
                </RNAnimated.Text>
                 <RNAnimated.Text
                  style={{
                    color: "#fefefe",
                    fontFamily: "Mont",
                    transform: [{ scale: reviewScale }],
                    
                  }}
                >
                  <Text style={{fontFamily: "Mont", fontSize: 11, color: "#fff", textAlign: "center"}}>Afin d'echanger les coordonnées</Text>
                </RNAnimated.Text>
              </TouchableOpacity>
            )}
          </View>

          {/* STATUT ACCORD */}
          {dealProposedByMe && !dealAccepted  && <Text style={styles.dealStatus}>Accord non validé — coordonnées bloquées</Text>}
          {dealAccepted && <Text style={styles.dealAccepted}>Accord validé 🤝</Text>}

          {/* COORDONNÉES */}
          

          {dealAccepted && contact && (
                      <View style={styles.contactBox}>
                        <Text style={{ textAlign: "center", fontFamily: "Montt", marginBottom: 10, color: "#1a5b4f" }}>Coordonnées</Text>
                                        <View style={{ alignItems: "center", marginBottom: 10}} accessible accessibilityLabel={`Client ${conversation.pro?.name}`}>
          
                                                         <Image source={{ uri: conversation.pro?.profileImage?.url }} style={{ height: 70, width: 70, borderRadius: 35 }} />
          
          
                            <Text style={{ fontFamily: "Londrina", fontSize: 15 }}>{conversation.pro?.name}</Text>
                          </View>
                          <View style={{gap: 10}}>
                            {contact.phone && (
                              <TouchableOpacity
                                onPress={() => Linking.openURL(`tel:${contact.phone}`)}
                                accessible
                                accessibilityRole="button"
                                accessibilityLabel={`Appeler ${conversation.pro?.name}`}
                                accessibilityHint={`Lancer un appel au ${contact.phone}`}
                                style={{backgroundColor: "#eeeeee", paddingBlock: 6, paddingInline: 12, borderRadius: 20, alignItems: "center", borderWidth: 1, borderColor: "#155d3b5d"}} >
                                <Text style={[styles.contactText, {letterSpacing: 0.5}]}>📞 {contact.phone}</Text>
                              </TouchableOpacity>
                            )}
                            {contact.email && (
                              <TouchableOpacity
                                onPress={() => Linking.openURL(`mailto:${contact.email}`)}
                                accessible
                                accessibilityRole="button"
                                accessibilityLabel={`Envoyer un email à ${conversation.pro?.name}`}
                                accessibilityHint={`Envoyer un email à ${contact.email}`}
                                style={{backgroundColor: "#eeeeee", paddingBlock: 6, paddingInline: 12, borderRadius: 20, alignItems: "center", borderWidth: 1, borderColor: "#155d3b5d"}} >
                                <Text style={styles.contactText}>✉️ {contact.email}</Text>
                              </TouchableOpacity>
                            )}
                          </View>
                      </View>
                    )}

          

          {canReview && !missionCompleted && (
            <TouchableOpacity
              style={styles.completeButton}
              onPress={openReviewModal}
            >
              <Text style={{ color: "#fff", fontFamily: "Mont" }}>
                {clientHasReviewed ? "Modifier votre avis ✏️" : "Terminer la mission ⭐"}
              </Text>

            </TouchableOpacity>
          )}

          {missionCompleted && (
            <Text style={{ textAlign: "center", margin: 10, color: "green", fontFamily: "Kanitt" }}>
              🎉 Mission terminée !
            </Text>
          )}

          <Modal
            visible={reviewModal}
            transparent
            animationType="slide"
          >
            <View style={styles.modalOverlay}>

              <View style={styles.modal}>

                <Text style={styles.modalTitle}>
                  Comment s'est passée la mission ?
                </Text>

                {/* étoiles */}

                <View style={styles.stars}>
                  {[1, 2, 3, 4, 5].map((s) => (
                    <TouchableOpacity key={s} onPress={() => setRating(s)}>
                      <Text style={{ fontSize: 30 }}>
                        {s <= rating ? "⭐" : "☆"}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>

                <TextInput
                  placeholder="Votre commentaire (optionnel)"
                  value={comment}
                  onChangeText={setComment}
                  style={styles.inputModal}
                />

                <TouchableOpacity style={{ borderRadius: 20, marginBlock: 8, backgroundColor: "#1a5b4f", alignItems: "center", justifyContent: "center", padding: 10, width: 180 }} onPress={pickReviewImages}>
                  <Text style={{ fontFamily: "Mont", color: "#fff" }}>Ajouter des photos</Text>
                </TouchableOpacity>

                <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
                  {reviewImages.map((img, i) => (
                    <View key={i} style={{ position: "relative", margin: 5 }}>

                      <Image
                        source={{ uri: img.uri || img.url }}
                        style={{ width: 70, height: 70, borderRadius: 8 }}
                      />

                      <TouchableOpacity
                        onPress={() =>
                          setReviewImages(prev => prev.filter((_, index) => index !== i))
                        }
                        style={{
                          position: "absolute",
                          top: -5,
                          right: -5,
                          backgroundColor: "red",
                          borderRadius: 10,
                          padding: 4
                        }}
                      >
                        <Text style={{ color: "#fff", fontSize: 10 }}>✕</Text>
                      </TouchableOpacity>

                    </View>
                  ))}
                </View>

                <TouchableOpacity style={styles.sendReview} onPress={submitReview}>
                  <Text style={{ color: "#fff", fontFamily: "Mont" }}>Envoyer l'avis</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={() => setReviewModal(false)}>
                  <Text style={{ textAlign: "center", marginTop: 10, fontFamily: "Mont" }}>Fermer</Text>
                </TouchableOpacity>

              </View>
            </View>
          </Modal>


          <View style={{
  flexDirection: "row",
  alignItems: "center",
  paddingBlock: 10,
  paddingInline: 10,
  justifyContent: "space-between",
  width: "100%"
}}>
  <View style={{ flexDirection: "row", alignItems: "center", flex: 1, minWidth: 0 }}>
    {displayedUser?.profileImage?.url && (
      <Image
        source={{ uri: displayedUser.profileImage.url }}
        style={{
          width: 50,
          height: 50,
          borderRadius: 25,
          marginRight: 10,
          flexShrink: 0
        }}
      />
    )}

    <Text
      ellipsizeMode="tail"
       style={{
      fontSize: 17.5,
      fontFamily: "Montt",
      color: "#1a5b4f",
      flex: 1,
      flexShrink: 1
      
    }}>
      {displayedUser?.name || "Utilisateur"}
    </Text>
  </View>

  {!isProViewing && (
    <View style={{
      alignItems: "center",
      justifyContent: "center",
      marginTop: 20,
    }}>
      <TouchableWithoutFeedback
        accessible
        accessibilityRole="button"
        accessibilityLabel={`Voir le profil de ${displayedUser?.name}`}
        onPress={openProfile}
        onPressIn={onPressIn}
        onPressOut={onPressOut}
      >
        <RNAnimated.View style={{
          transform: [{ scale: scaleAnim }],
          alignItems: "center",
          justifyContent: "center",
          flexShrink: 0
        }}>
          <LinearGradient
            colors={["#30a590", "#1a5b4f"]}
            style={{
              padding: 12,
              marginBottom: 20,
              borderRadius: 18
            }}
          >
            <Text style={styles.buttonText}>Voir profil</Text>
          </LinearGradient>
        </RNAnimated.View>
      </TouchableWithoutFeedback>
    </View>
  )}
</View>

          {/* MESSAGES */}
          {conversation.messages.length > 0 &&
            <LinearGradient colors={["#cecececb", "#7f7f7fec"]} style={{ flex: 1, borderRadius: 20, padding: 3 }}>
              <ScrollView
                ref={scrollRef}
                style={styles.messages}
                onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
              >
                {conversation.messages.map((msg, i) => {
  const isMe = msg.from._id === currentUserId;

  const otherUserId =
    conversation.client?._id === currentUserId
      ? conversation.pro?._id
      : conversation.client?._id;

  const isRead = msg.readBy?.includes(otherUserId || "");

  const currentDate = getDateKey(msg.createdAt);

  const previousDate =
    i > 0
      ? getDateKey(conversation.messages[i - 1].createdAt)
      : null;

  const showDate = currentDate !== previousDate;

  return (
    <View key={msg.tempId || `${msg.createdAt}-${i}`}>

      {/* Séparateur de date */}
      {showDate && (
        <View style={styles.dateSeparator}>
          <Text style={styles.dateSeparatorText}>
            {formatMessageDate(msg.createdAt)}
          </Text>
        </View>
      )}

      {/* Message */}
      <View
        style={[
          styles.messageRow,
          isMe ? styles.myRow : styles.otherRow,
        ]}
      >
        <View
          style={[
            styles.messageBubble,
            isMe ? styles.myMessage : styles.otherMessage,
          ]}
        >
          {!isMe && (
            <Text style={styles.author}>{msg.from.name}</Text>
          )}

          {msg.content ? (
            <Text style={styles.messageText}>
              {msg.content}
            </Text>
          ) : null}

          {msg.images && msg.images.length > 0 && (
            <View style={styles.messageImagesContainer}>
              {msg.images.map((image, imageIndex) => (
                <TouchableOpacity
                  key={`${image.public_id || image.url}-${imageIndex}`}
                  activeOpacity={0.9}
                >
                  <Image
                    source={{ uri: image.url }}
                    style={styles.messageImage}
                    resizeMode="cover"
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}

          <View style={styles.messageFooter}>
            <Text style={styles.time}>
              {new Date(msg.createdAt).toLocaleTimeString("fr-FR", {
                hour: "2-digit",
                minute: "2-digit",
              })}
            </Text>

            {isMe && (
              msg.sending ? (
                <Text style={[styles.readStatus, { color: "#999" }]}>
                  ⏳ Envoi...
                </Text>
              ) : (
                <Text style={styles.readStatus}>
                  {isRead ? "✓✓ lu" : "✓"}
                </Text>
              )
            )}
          </View>
        </View>
      </View>
    </View>
  );
})}
              </ScrollView>
            </LinearGradient>
          }

          {selectedImages.length > 0 && (
  <ScrollView
    horizontal
    showsHorizontalScrollIndicator={false}
    style={styles.selectedImagesContainer}
  >
    {selectedImages.map((img, index) => (
      <View key={`${img.uri}-${index}`} style={styles.selectedImageWrapper}>

        <Image
          source={{ uri: img.uri }}
          style={styles.selectedImage}
        />

        <TouchableOpacity
          style={styles.removeImageButton}
          onPress={() => removeSelectedImage(index)}
        >
          <Text style={styles.removeImageText}>✕</Text>
        </TouchableOpacity>

      </View>
    ))}

    <TouchableOpacity
      style={styles.sendImagesButton}
      onPress={sendImages}
      disabled={sendingImages}
    >
      {sendingImages ? (
        <ActivityIndicator color="#fff" />
      ) : (
        <Text style={styles.sendImagesText}>
          Envoyer
        </Text>
      )}
    </TouchableOpacity>
  </ScrollView>
)}

          {/* INPUT */}
          <View style={{flexDirection: "row", alignItems: "center"}}>
          <View style={styles.inputContainer}>

  

  <TextInput
    style={styles.inputMsg}
    value={message}
    onChangeText={setMessage}
    placeholder="Votre message..."
  />

  <TouchableOpacity
    style={styles.sendButton}
    onPress={sendMessage}
  >
    <Text style={styles.sendArrow}>➜</Text>
  </TouchableOpacity>

</View>
<TouchableOpacity
    style={styles.photoButton}
    onPress={pickMessageImages}
    disabled={sendingImages}
  >
    <Image source={camera} style={styles.photoIcon}/>
  </TouchableOpacity>
  </View>
        </ScrollView>
      </KeyboardAvoidingView>

    </View>
  );
}

const styles = StyleSheet.create({
  backgroundImage: {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  width: "100%",
  height: "100%",
  resizeMode: "cover",
},
  actions: { flexDirection: "row", justifyContent: "space-around", padding: 10 },
  button: { backgroundColor: "#007AFF", padding: 16, borderRadius: 22, flexDirection: "column", alignItems: "center" },
  buttonText: { color: "white", fontFamily: "Mont", fontSize: 13 },
  dealStatus: { textAlign: "center", color: "#1a5b4f", marginBottom: 5, fontFamily: "Mont" },
  dealAccepted: { textAlign: "center", color: "green", fontFamily: "Kanito", marginBottom: 5 },
  contactBox: { padding: 16, backgroundColor: "#ffffff", borderRadius: 30, marginVertical: 10, width: "100%", shadowColor: "#000",shadowOpacity: 0.18,
  shadowRadius: 10,
  shadowOffset: {
    width: 0,
    height: 4,
  },

  elevation: 5,
alignItems: "center"},
  contactText: { fontSize: 16, marginBottom: 5, fontFamily: "Kanito", color: "#007AFF" },
  messages: { padding: 15 },
messageBubble:{
    maxWidth:"80%",
    elevation:3,
    shadowColor:"#000",
    shadowOpacity:0.08,
    shadowRadius:5,
    shadowOffset:{width:0,height:2},
},
  myMessage: {
  backgroundColor: "#DCF8C6",
  borderTopRightRadius: 22,
  borderTopLeftRadius: 22,
  borderBottomLeftRadius: 22,
  borderBottomRightRadius: 4,
  padding: 14
},
  otherMessage: {
  backgroundColor: "#eee",
  borderTopLeftRadius: 22,
  borderTopRightRadius: 22,
  borderBottomLeftRadius: 4,
  borderBottomRightRadius: 22,
  padding: 14,
},
  author: { fontFamily: "Londrinak", marginBottom: 3 },
inputContainer:{
    flexDirection:"row",
    backgroundColor:"#fff",
    borderRadius:30,
    padding:6,
    alignItems:"center",
    elevation:6,
    shadowColor:"#000",
    shadowOpacity:0.08,
    shadowRadius:6,
    shadowOffset:{width:0,height:3},
    marginTop:12,
    marginBottom:10,
    width: "90%"
},

inputMsg:{
    flex:1,
    paddingHorizontal:18,
    paddingVertical:12,
    fontFamily:"Mont",
    fontSize:15,
},

sendButton:{
    width:48,
    height:48,
    borderRadius:24,
    backgroundColor:"#1a5b4f",
    justifyContent:"center",
    alignItems:"center",
},

sendArrow:{
    color:"#fff",
    fontSize:22,
    fontWeight:"bold",
},
  input: { flex: 1, borderWidth: 1, borderColor: "#ccc", backgroundColor: "#fff", fontFamily: "Mont", borderRadius: 8, marginRight: 10, padding: 8 },
  inputModal: {
    borderColor: "#ccc", backgroundColor: "#fff", fontFamily: "Mont", padding: 8, borderWidth: 1, borderRadius: 8, width: "100%"
  },
  messageRow: {
    flexDirection: "row",
    marginBottom: 10,
    alignItems: "flex-end"
  },

  myRow: {
    justifyContent: "flex-end"
  },

  otherRow: {
    justifyContent: "flex-start",
  },

  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    marginRight: 6
  },

  messageText: {
    fontFamily: "Mont",
    letterSpacing: -0.6
  },

  messageFooter: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginTop: 5
  },

  time: {
    fontSize: 10,
    color: "#777",
    marginRight: 4,
    fontFamily: "Londrina"
  },

  readStatus: {
    fontSize: 10,
    color: "#007AFF",
    fontFamily: "Londrina"
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center"
  },

  modal: {
    backgroundColor: "white",
    padding: 20,
    borderRadius: 10,
    width: "85%",
    alignItems: "center"
  },

  modalTitle: {
    fontSize: 18,
    fontFamily: "Montt",
    marginBottom: 15,
    textAlign: "center"
  },

  stars: {
    flexDirection: "row",
    justifyContent: "center",
    marginBottom: 20
  },
  sendReview: { width: "100%", backgroundColor: "#007AFF", padding: 12, borderRadius: 8, alignItems: "center", marginBlock: 10 },


  completeButton: {
    backgroundColor: "#007AFF",
    padding: 10,
    borderRadius: 14,
    alignItems: "center",
    margin: 10,
    width: 260,
    alignSelf: "center"
  },
  glowButtonWrapper: {
  width: 190,
  height: 72,
  borderRadius: 24,
  alignItems: "center",
  justifyContent: "center",

  shadowColor: "#00d9ff",
  shadowOpacity: 0.8,
  shadowRadius: 12,
  shadowOffset: {
    width: 0,
    height: 0,
  },
  elevation: 8,
},

glowSvg: {
  position: "absolute",
  left: 0,
  top: 0,
   width: 190,
  height: 72,
},

dealButton: {
  width: 184,
  minHeight: 66,

  backgroundColor: "#007AFF",

  paddingHorizontal: 14,
  paddingVertical: 8,

  alignItems: "center",
  justifyContent: "center",

  borderRadius: 20,

  gap: 3,
},


dealButtonTitle: {
  color: "#fff",
  fontFamily: "Montmed",
  fontSize: 15,
  textAlign: "center",
},

dealButtonSubtitle: {
  color: "rgba(255,255,255,0.9)",
  fontFamily: "Mont",
  textAlign: "center",
  fontSize: 11,
},
selectedImagesContainer: {
  paddingHorizontal: 10,
  paddingVertical: 8,
},

selectedImageWrapper: {
  position: "relative",
  marginRight: 10,
},

selectedImage: {
  width: 70,
  height: 70,
  borderRadius: 12,
},

removeImageButton: {
  position: "absolute",
  top: -6,
  right: -6,
  width: 22,
  height: 22,
  borderRadius: 11,
  backgroundColor: "#e53935",
  alignItems: "center",
  justifyContent: "center",
},

removeImageText: {
  color: "#fff",
  fontSize: 12,
  fontWeight: "bold",
},

photoButton: {
  width: 42,
  height: 42,
  borderRadius: 21,
  justifyContent: "center",
  alignItems: "center",
},

photoIcon: {
height: 32, width: 32},

sendImagesButton: {
  height: 70,
  paddingHorizontal: 18,
  borderRadius: 12,
  backgroundColor: "#1a5b4f",
  justifyContent: "center",
  alignItems: "center",
},

sendImagesText: {
  color: "#fff",
  fontFamily: "Mont",
},
messageImagesContainer: {
  flexDirection: "row",
  flexWrap: "wrap",
  gap: 6,
  marginTop: 6,
},

messageImage: {
  width: 180,
  height: 180,
  borderRadius: 12,
},
dateSeparator: {
  alignSelf: "center",
  backgroundColor: "rgba(255,255,255,0.92)",
  paddingHorizontal: 16,
  paddingVertical: 7,
  borderRadius: 20,
  marginTop: 16,
  marginBottom: 14,
  elevation: 2,
},

dateSeparatorText: {
  fontFamily: "Montmed",
  fontSize: 11,
  color: "#1a5b4f",
  textTransform: "capitalize",
}
});