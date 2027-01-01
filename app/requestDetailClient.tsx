import BackButton from "@/components/BackButton";
import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  ImageBackground,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import logo from "../assets/briconnect33.png";
import fond from "../assets/convert_1.png";
import pin1 from "../assets/icons/pin1.png";
import pin2 from "../assets/icons/pin2.png";
import RequestImages from "../components/RequestImages"; // ← notre nouveau composant
import { useApi } from "../services/api";




type UserType = {
  _id: string;
  name: string;
  profileImage?: { url: string };
};

type MessageType = {
  from: UserType;
  content: string;
  readBy: string[];
  createdAt: string;
};

type ConversationType = {
  _id: string;
  pro: UserType;
  messages: MessageType[];
  pinnedBy?: string[];
};

type ImageType = {
  _id: string;
  url: string;
  public_id: string;
};

type OfferType = {
  pro: string | UserType;
  price?: number;
  proposedDate?: string;
  message?: string;
};

type RequestType = {
  _id: string;
  title: string;
  description?: string;
  category: string;
  location: string;
  budget: number;
  status: string;
  images?: ImageType[];
  client: UserType;
  conversations: ConversationType[];
  offers?: OfferType[];
  createdAt?: string;
  views?: number

};

export default function RequestDetailClient() {
  const { apiFetch, user } = useApi();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const id = params.id;
  const userId = user?.userId;

  const [request, setRequest] = useState<RequestType | null>(null);
  const [loading, setLoading] = useState(true);

  const formatDate = (dateString?: string) => {
  if (!dateString) return "";
  return new Date(dateString).toLocaleDateString("fr-FR");
};

  const scrollY = new Animated.Value(0);
      
        const headerOpacity = scrollY.interpolate({
        inputRange: [0, 60],
        outputRange: [0, 1],
        extrapolate: "clamp",
      });
      
      const fadeOut = scrollY.interpolate({
        inputRange: [0, 100],
        outputRange: [1, 0],
        extrapolate: "clamp",
      });
      
      const translateY = scrollY.interpolate({
        inputRange: [0, 100],
        outputRange: [0, -40],
        extrapolate: "clamp",
      });
      
      const scale = scrollY.interpolate({
        inputRange: [0, 100],
        outputRange: [1, 0.90],
        extrapolate: "clamp",
      });

  // 🔹 Refetch à chaque focus
  useFocusEffect(
    useCallback(() => {
      if (!id) return;
      const fetchRequest = async () => {
        try {
          const data = await apiFetch(`/requests/${id}`);
          setRequest(data);
        } catch (err) {
          console.error("Erreur fetch request detail:", err);
        } finally {
          setLoading(false);
        }
      };
      fetchRequest();
    }, [id])
  );


  const togglePin = async (conv: ConversationType) => {
  const isPinned = userId
    ? conv.pinnedBy?.includes(userId)
    : false;

  try {
    await apiFetch(`/conversations/${conv._id}/pin`, {
      method: isPinned ? "DELETE" : "POST",
    });

    setRequest(prev => {
      if (!prev || !userId) return prev;

      return {
        ...prev,
        conversations: prev.conversations.map(c => {
          if (c._id !== conv._id) return c;

          return {
            ...c,
            pinnedBy: isPinned
              ? (c.pinnedBy ?? []).filter(id => id !== userId)
              : [...(c.pinnedBy ?? []), userId],
          };
        }),
      };
    });
  } catch (e) {
    console.log(e);
  }
};


  const sortedConversations = [...(request?.conversations ?? [])].sort((a, b) => {
  const aPinned = userId ? (a.pinnedBy?.includes(userId) ?? false) : false;
  const bPinned = userId ? (b.pinnedBy?.includes(userId) ?? false) : false;

  if (aPinned === bPinned) return 0;
  return aPinned ? -1 : 1;
});

  if (loading) return <View style={[styles.container, {marginTop: 300, gap: 10}]}>
        <Image source={logo} style={{width: 160, height: 160}}/>
        <ActivityIndicator color={"#1a5b4f"} />
      </View>;
  if (!request) return <Text>Demande introuvable</Text>;

  return (
      <ImageBackground source={fond} style={{flex: 1}}>
              <Animated.View style={{ opacity: headerOpacity, flexDirection: "row", alignItems: "center", position: "relative", top: 30, paddingBottom: 15 }}>
                <Image source={logo} style={{ height: 60, width: 60 }} />
                <Text style={{ fontFamily: "Montt", fontSize: 16}}>{request.title.slice(0,1).toUpperCase() + request.title.slice(1, request.title.length)}</Text>
              
</Animated.View>
    <BackButton />
<Animated.ScrollView
        contentContainerStyle={styles.container}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { y: scrollY } } }],
          { useNativeDriver: false }
        )}
        scrollEventThrottle={6}
        
      > 
      <Animated.View
              style={{
                alignItems: "center",
                marginBlock: 10,
                justifyContent: "center",
                width: "100%",
                opacity: fadeOut,
                transform: [{ translateY }, { scale }],
                flexDirection: "row",
                
              }}
            >
            <LinearGradient 
            colors={[ "#30a590", "#1a5b4f" ]} 
            style={{padding: 20, borderRadius: 26, width: "100%", flexDirection: "column", justifyContent: "space-between"}}
            accessible
  accessibilityLabel={`Demande ${request.title}, catégorie ${request.category}, budget ${request.budget} euros, à ${request.location}`}
  >
    <View style={styles.heroTop}>
                      <View style={{flex: 1}}>
                              <Text style={styles.title}>{request.title.slice(0,1).toUpperCase() + request.title.slice(1, request.title.length)}</Text>
                              <Text style={styles.heroSubtitle}>
                                                  {formatDate(request?.createdAt)}
                                              </Text>
                                              </View>
                                              <Image
                                                              source={{uri: request?.client?.profileImage?.url}}
                                                              style={styles.heroAvatar}
                                                          />
                                                          </View>
                    <View style={styles.heroBadges}>
                                    <View style={styles.heroBadge}>
                                                    <Text style={styles.heroBadgeText}>
                                                        🔧 {request.category}
                                                    </Text>
                                                </View>
                                    
                                                <View style={styles.heroBadge}>
                                                    <Text style={styles.heroBadgeText}>
                                                        📍 {request.location}
                                                    </Text>
                                                </View>
                                    
                                                <View style={styles.heroBadge}>
                                                    <Text style={styles.heroBadgeText}>
                                                        💰 {request.budget <= 0 ? "À définir" : request.budget + " €"}
                                                    </Text>
                                                </View>
                                                </View>

                                        <Text style={{fontFamily: "Montmed", color: "#fff", alignSelf: "flex-end"}}>{request?.views ?? 0} {request?.views === 1 ? "vue" : "vues"}</Text>

                    
                    
                    </LinearGradient>
                    </Animated.View>

                    {request.description &&
                    <View style={styles.sectionDescription}>
                        <Text style={styles.sectionTitle}>Description</Text>
                    
                        
                    
                        <Text style={styles.descriptionText}>
                            {request.description}
                        </Text>
                        </View>
}

      {/* 🔹 Composant images avec upload/suppression/preview */}
      <RequestImages request={request} setRequest={setRequest} />

      {/* 🔹 Conversations */}
      <Text 
      style={{ marginTop: 16, fontFamily: "Montt", fontSize: 15 }} accessible
  accessibilityRole="header"
  accessibilityLabel="Liste des conversations avec les professionnels" >
    Conversations avec les pros
    </Text>
      {
      sortedConversations?.map((conv) => {
        if (!conv.pro) return null;
const isPinned = userId ? conv.pinnedBy?.includes(userId) : false;

const offerExists = request.offers?.some((offer) => {
  const offerProId =
    typeof offer.pro === "string"
      ? offer.pro
      : offer.pro?._id;

  return (
    offerProId === conv.pro._id &&
    // L'offre doit encore être en attente
    !request.assignedPros?.some(
      (assignment) =>
        (typeof assignment.pro === "string"
          ? assignment.pro
          : assignment.pro?._id) === conv.pro._id &&
        assignment.status === "active"
    )
  );
}) ?? false;

        const unread = userId
  ? conv.messages?.filter(
      (m) =>
        !m.readBy?.includes(userId) &&
        m.from._id !== userId
    ).length || 0
  : 0;

        const openConversation = async () => {
  

  // 🔥 force refresh
  setRequest(prev => {
    if (!prev) return prev;

    return {
      ...prev,
      conversations: prev.conversations.map(c =>
        c._id === conv._id
          ? {
              ...c,
              messages: c.messages.map(m => ({
                ...m,
                readBy: [...(m.readBy || [])]
              }))
            }
          : c
      )
    };
  });

  router.push({ pathname: "/conversation", params: { id: conv._id } });
};

        return (
          <TouchableOpacity 
          key={conv._id} 
          style={styles.conversationCard} 
          onPress={openConversation}
          accessible
  accessibilityRole="button"
  accessibilityLabel={`Conversation avec ${conv.pro?.name ?? "professionnel"}`}
  accessibilityHint="Ouvrir la discussion"
  >
            {conv.pro.profileImage?.url && <Image source={{ uri: conv.pro.profileImage.url }} style={styles.avatar} accessible={false} />}
            <View style={{ flex: 1 }}>
              <Text style={{ fontFamily: "Londrinak", fontSize: 17, color: "#fff" }}>{conv.pro?.name ?? "Professionnel"}</Text>
              {conv.messages?.length > 0 && <Text numberOfLines={1} style={{fontFamily: "Kanit", color: "#fff"}} accessible
  accessibilityLabel={`Dernier message : ${conv.messages?.at(-1)?.content || "Aucun message"}`}>{conv.messages[conv.messages.length - 1].content}</Text>}
            </View>
           
            <View style={{ alignItems: "center", gap: 8 }}>
  <TouchableOpacity
    onPress={() => togglePin(conv)}
    hitSlop={10}
  >
    <Image
      source={isPinned ? pin2 : pin1}
      style={{ width: 20, height: 20 }}
    />
  </TouchableOpacity>

  {unread > 0 && (
    <View
      style={styles.unreadBadge}
      accessible
      accessibilityLabel={`${unread} messages non lus`}
    >
      <Text style={styles.unreadText}>{unread}</Text>
    </View>
  )}

  {offerExists && (
    <View style={styles.offerBadge}>
      <Text style={styles.offerBadgeText}>Offre</Text>
    </View>
  )}
</View>
          </TouchableOpacity>
        );
      })}
    </Animated.ScrollView>
    </ImageBackground>
  );
}

const styles = StyleSheet.create({
  container: {paddingTop: 40,
    paddingInline: 10,
paddingBottom: 140,
 alignItems: "center"
 },
  title: { fontSize: 22, fontFamily: "Londrinak", marginBottom: 8, color: "#fff", textShadowColor: "#000", textShadowRadius: 2, textShadowOffset: {width: 2, height: 2}, padding: 2 },
  heroAvatar: {  width: 60,
  height: 60,
  borderRadius: 30,
  borderWidth: 2,
  borderColor: "#fff",
  backgroundColor: "#ddd",
 },
 avatar: {
 width: 50,
  height: 50,
  borderRadius: 25,
  borderColor: "#fff",
  borderWidth: 1
 },
  conversationCard: { flexDirection: "row", alignItems: "center", gap: 10, paddingInline: 12, paddingBlock: 16, borderWidth: 2, borderColor: "#1a5b4f60", borderRadius: 30, borderBottomLeftRadius: 4, marginTop: 10, backgroundColor: "#2b927f", width: "90%" },
  unreadBadge: { backgroundColor: "red", borderRadius: 10, width: 20, height: 20, justifyContent: "center", alignItems: "center", marginLeft: 8 },
  unreadText: { color: "white", fontSize: 12, fontFamily: "Montt" },
  heroSubtitle: {
  color: "rgba(255,255,255,0.92)",
  fontFamily: "Montmed",
  marginTop: 2,
  paddingInlineStart: 2
},
heroBadges: {
  flexDirection: "row",
  flexWrap: "wrap",
  gap: 8,
  marginBlock: 18,
},

heroBadge: {
  backgroundColor: "rgba(255, 255, 255, 0.28)",
  paddingHorizontal: 12,
  paddingVertical: 8,
  borderRadius: 20,
  alignItems: "center",
  justifyContent: "center",
  borderColor: "#ffffff48",
    borderWidth: 1,
},

heroBadgeText: {
  color: "#fff",
  fontFamily: "Montt",
  fontSize: 13,
},
heroTop: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "flex-start",
},
sectionTitle: {
  fontSize: 22,
  fontFamily: "Montt",
  color: "#1a5b4f",
  marginBottom: 4,
  letterSpacing: 0.4,
},


sectionDescription: {
  width: "100%",
  backgroundColor: "#fff",
  borderRadius: 22,
  padding: 20,
  marginTop: 10,
  marginBottom: 10,

  shadowColor: "#000",
  shadowOpacity: 0.18,
  shadowRadius: 12,
  shadowOffset: {
    width: 0,
    height: 6,
  },

  elevation: 5,
},

descriptionText: {
  fontFamily: "Londrina",
  fontSize: 16,
  color: "#444",
  lineHeight: 26,
  textAlign: "justify",
},

offerBadge: {
  backgroundColor: "#1a5b4f",
  borderRadius: 12,
  paddingHorizontal: 9,
  paddingVertical: 5,
  alignItems: "center",
  justifyContent: "center",
},

offerBadgeText: {
  color: "#fff",
  fontSize: 11,
  fontFamily: "Montt",
},
});