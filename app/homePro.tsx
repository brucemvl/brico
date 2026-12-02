import { useFonts } from "expo-font";
import { LinearGradient } from "expo-linear-gradient";
import * as Notifications from 'expo-notifications';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Animated,
  Image,
  PanResponder,
  RefreshControl,
  Share,
  StyleSheet,
  Text,
  TouchableOpacity,
  View
} from "react-native";
import logo from "../assets/briconnect33.png";
import fond from "../assets/convert_1.png";
import budget from "../assets/icons/dollar.png";
import enveloppe from "../assets/icons/envelope.png";
import msg from "../assets/icons/enveloppe.png";
import map from "../assets/icons/map.png";
import location from "../assets/icons/marker.png";
import notifIcon from "../assets/icons/notif.png";
import settings from "../assets/icons/settingss.png";
import share from "../assets/icons/sharee.png";
import star from "../assets/icons/star.png";
import tool from "../assets/icons/wrench.png";
import { useApi } from "../services/api";
import CoachCardPro from "./coachCardPro";





type RequestType = {
  _id: string;
  title: string;
  category: string;
  location: string;
  distanceKm?: number | null;
  budget: number;
  status: "open" | "in_progress" | "completed";
  hasUnread?: boolean;
  unreadType?: "message" | "deal" | "update" | "review";
  images?: { url: string }[];
  bumpedAt?: string;
assignedPros?: {
  pro: string;
  status: "active" | "cancelled" | "completed";
  agreedAt?: string;
  cancelledAt?: string;
  completedAt?: string;
  reviewByClient?: boolean;
  reviewByPro?: boolean;
}[];

myAssignmentStatus?: "active" | "cancelled" | "completed" | null;

createdAt?: string;
views?: number;
};

type Improvement = {
  priority: number;
  icon: string;
  title: string;
  description: string;
  action?: {
    type: string;
    requestId?: string;
    label: string;
  };
};

type CoachPro = {
  score: number;
  level: string;
  title: string;
  subtitle: string;
  strengths: {
    icon: string;
    title: string;
    description: string
  }[];
  improvements: Improvement[];
};

const categories = ["Plomberie", "Peinture", "Agencement", "Electricité", "Carrelage", "Divers", "Jardinage", "Demenagement"];

const defaultAvatar = "https://res.cloudinary.com/dwjssp2pd/image/upload/v1773074497/default_pro.jpg";




export default function HomePro() {
  type ProfileType = {
    _id?: string;
  name?: string;
  location?: string;
  profileImage?: { url?: string };
  averageRating?: number;
  proBadge?: boolean
};
const [coach, setCoach] = useState<CoachPro | null>(null);

const [requestView, setRequestView] = useState<"requests" | "deals" | "completed">("requests");
const [pickerOpen, setPickerOpen] = useState(false);

  const router = useRouter();
  const { apiFetch, logout } = useApi();
  const [profile, setProfile] = useState<ProfileType | null>(null);

  const [requests, setRequests] = useState<RequestType[]>([]);
  const [skills, setSkills] = useState<string[]>([]);
  const [activeFilter, setActiveFilter] = useState<"skills" | "all" | string>("all");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [conversations, setConversations] = useState<any[]>([]);

  const [radiusKm, setRadiusKm] = useState<number | null>(null);
const [draftRadiusKm, setDraftRadiusKm] = useState(25);


const [sliderWidth, setSliderWidth] = useState(0);

const sliderPosition = useRef(new Animated.Value(0)).current;
const sliderStartX = useRef(0);
const radiusRef = useRef(draftRadiusKm);
const sliderWidthRef = useRef(0);

const updateSlider = (value: number) => {
  const radius = Math.max(1, Math.min(100, Math.round(value)));

  radiusRef.current = radius;
  setDraftRadiusKm(radius);

  const position = sliderWidthRef.current * ((radius - 1) / 99);
  sliderPosition.setValue(position);
};

useEffect(() => {
  radiusRef.current = draftRadiusKm;
}, [draftRadiusKm]);

const sliderPanResponder = useRef(
  PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,

    onPanResponderGrant: (event) => {
      const x = Math.max(
        0,
        Math.min(sliderWidthRef.current, event.nativeEvent.locationX - 12)
      );

      sliderStartX.current = x;

      const radius =
        1 + (x / Math.max(sliderWidthRef.current, 1)) * 99;

      updateSlider(radius);
    },

    onPanResponderMove: (_, gestureState) => {
      const x = Math.max(
        0,
        Math.min(
          sliderWidthRef.current,
          sliderStartX.current + gestureState.dx
        )
      );

      const radius =
        1 + (x / Math.max(sliderWidthRef.current, 1)) * 99;

      updateSlider(radius);
    },

    onPanResponderRelease: () => {
  setRadiusKm(radiusRef.current);
},

    onPanResponderTerminate: () => {
  setRadiusKm(radiusRef.current);
},
  })
).current;



  const ITEMS_PER_PAGE = 10;
   const [visibleCount, setVisibleCount] = useState(ITEMS_PER_PAGE);
  

  const shareApp = async () => {
    try {
      await Share.share({
        message:
          `Découvre Briconnect !\n` +
          `Trouvez un bricoleur facilement\n` +
          `👉 https://brico-8fih.onrender.com/download`,
      });
    } catch (error) {
      console.error(error);
    }
  };


  const scrollY = new Animated.Value(0);

  const headerOpacity = scrollY.interpolate({
  inputRange: [0, 100],
  outputRange: [0, 1],
  extrapolate: "clamp",
});

const settingsOpacity = scrollY.interpolate({
  inputRange: [0, 100],
  outputRange: [1, 0.6], // 👈 devient transparent
  extrapolate: "clamp",
});

const fadeOut = scrollY.interpolate({
  inputRange: [0, 720],
  outputRange: [1, 0],
  extrapolate: "clamp",
});

const translateY = scrollY.interpolate({
  inputRange: [0, 820],
  outputRange: [0, -40],
  extrapolate: "clamp",
});

const scale = scrollY.interpolate({
  inputRange: [0, 220],
  outputRange: [1, 0.90],
  extrapolate: "clamp",
});


const fetchConversations = async () => {
  try {
    const data = await apiFetch("/conversations");
    setConversations(Array.isArray(data) ? data : []);
  } catch (err) {
    console.error("Erreur chargement conversations pro :", err);
  }
};

const updateBadge = async () => {
  const res = await apiFetch("/notifications/unread-count");
  await Notifications.setBadgeCountAsync(res.count);
};

const getUnreadIcon = (type?: string) => {
  switch (type) {
    case "message":
      return msg;
      case "review":
      return star;
    default:
      return notifIcon;
  }
};

  const [fontsLoaded] = useFonts({ 
    "Londrina": require("../assets/fonts/Londrina/LondrinaSolid-Regular.ttf"), 
    "Londrinak": require("../assets/fonts/Londrina/LondrinaSolid-Black.ttf"), 
    "Mont": require("../assets/fonts/Montserrat/Montserrat-Regular.ttf"), 
    "Montt": require("../assets/fonts/Montserrat/Montserrat-Bold.ttf"), 
    "Kanit": require("../assets/fonts/Kanit/Kanit-Regular.ttf"), 
    "Kanitt": require("../assets/fonts/Kanit/Kanit-Bold.ttf"), 
    "Kanito": require("../assets/fonts/Kanit/Kanit-Medium.ttf"), 
  });



const formatRelativeDate = (dateString?: string) => {
  if (!dateString) return "";

  const now = new Date();
  const date = new Date(dateString);

  const diffMs = now.getTime() - date.getTime();
  const diffMinutes = Math.floor(diffMs / (1000 * 60));
  const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffMinutes < 1) return "À l’instant";
  if (diffMinutes < 60) return `Il y a ${diffMinutes} min`;
  if (diffHours < 24) return `Il y a ${diffHours} h`;
  if (diffDays < 7) return `Il y a ${diffDays} jour${diffDays > 1 ? "s" : ""}`;

  return date.toLocaleDateString("fr-FR");
};

const formatRating = (value?: number) => {
  if (value == null) return "0";
  const rounded = Math.round((value + Number.EPSILON) * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(1);
};

const badgeBlink = React.useRef(new Animated.Value(1)).current;

useEffect(() => {
  Animated.loop(
    Animated.sequence([
      Animated.timing(badgeBlink, {
        toValue: 0,
        duration: 400,
        useNativeDriver: true,
      }),
      Animated.timing(badgeBlink, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
    ])
  ).start();
}, [badgeBlink]);

  // 🔹 Charger le profil
  useEffect(() => {
    

    const loadProfile = async () => {
      try {
        const data = await apiFetch("/users/me");
    setProfile(data);

    const coachData = await apiFetch("/users/me/pro-coach");
    setCoach(coachData);
      } catch (err) {
        console.log("Erreur profil", err);
      }
    };
    loadProfile();
  }, []);

  // 🔹 Fetch demandes + compétences
  const fetchRequests = async () => {

  try {
    const endpoint = "/requests/pro";

const data = await apiFetch(endpoint);

    if (!data) {
      console.log("API response vide");
      return;
    }

    console.log("REQUESTS APIIII:", data.requests);
    console.log("REQUESTS API:", data);

    setRequests(data.requests || []);
setSkills(data.skills || []);

  } catch (err) {
    console.error("Erreur fetch pro:", err);
  } finally {
    setLoading(false);
  }
};

useEffect(() => {
   setVisibleCount(ITEMS_PER_PAGE);
   },
    [activeFilter, requestView]);

const finish = requests.filter(r =>
  r.assignedPros?.some(
    ap =>
      ap.pro === profile?._id &&
      ap.status === "completed"
  )
);
console.log(finish.length)

  useFocusEffect(
    useCallback(() => {
      fetchRequests();
      fetchConversations();
    }, [])
  );


  const unreadConversationsCount = conversations.reduce(
  (total, conv) => {
    const unread = conv.messages?.filter(
      (message: any) =>
        !message.readBy?.some(
          (id: any) => id.toString() === profile?._id
        ) &&
        message.from?._id?.toString() !== profile?._id
    ).length ?? 0;

    return total + unread;
  },
  0
);

  const onRefresh = async () => {
  setRefreshing(true);
  await fetchRequests();
  setRefreshing(false);
};

  const requestViewLabels: Record<"requests" | "deals" | "completed", string> = {
  requests: "Demandes",
  deals: "Avec accord",
  completed: "Terminées",
};

const changeRequestView = (view: "requests" | "deals" | "completed") => {
  setRequestView(view);
  setPickerOpen(false);
  setActiveFilter(view === "requests" ? "skills" : "all");
};

  // 🔹 Logique de filtrage
const filteredRequests = (() => {
  let baseFiltered: RequestType[] = [];
  

  switch (requestView) {
    case "requests":
      baseFiltered = requests.filter(
        r => r.status === "open" || r.status === "in_progress"
      );
      break;

    case "deals":
      baseFiltered = requests.filter(
        r => r.assignedPros?.some(
          ap => ap.pro === profile?._id && ap.status === "active"
        )
      );
      break;

    case "completed":
      baseFiltered = requests.filter(
        r => r.assignedPros?.some(
          ap => ap.pro === profile?._id && ap.status === "completed"
        )
      );
      break;

    default:
      baseFiltered = requests;
  }

  if (radiusKm !== null) {
  baseFiltered = baseFiltered.filter((r) => {
    if (r.myAssignmentStatus != null) return true;

    if (r.distanceKm == null) return false;

    return r.distanceKm <= radiusKm;
  });
}

  // 🔹 filtre catégorie
  let finalFiltered =
    activeFilter === "skills"
      ? requestView === "requests"
        ? baseFiltered.filter(r => skills.includes(r.category))
        : baseFiltered
      : activeFilter === "all"
      ? baseFiltered
      : baseFiltered.filter(r => r.category === activeFilter);

  // 🔥 TRI PAR DATE (plus récent en haut)
  // 🔥 TRI PAR DERNIÈRE MODIFICATION OU AJOUT DE PHOTO
return finalFiltered.sort((a, b) => {
  const dateA = new Date(
    a.bumpedAt || a.createdAt || 0
  ).getTime();

  const dateB = new Date(
    b.bumpedAt || b.createdAt || 0
  ).getTime();

  return dateB - dateA;
});
})();

const visibleRequests = filteredRequests.slice(0, visibleCount);
 const hasMore = visibleCount < filteredRequests.length;

  // 🔹 HasUnread par catégorie pour pastille rouge
  const hasUnreadByCategory = React.useMemo(() => {
    return categories.reduce((acc, cat) => {
      acc[cat] = requests.some(r => r.category === cat && r.hasUnread);
      return acc;
    }, {} as Record<string, boolean>);
  }, [requests]);

  const unreadMessagesCount = requests.filter(
  request => request.hasUnread && request.unreadType === "message"
).length;

  // 🔹 Marquer conversation comme lue
  const openRequest = (request: RequestType) => {
  router.push({
    pathname: "/requestDetailPro",
    params: { id: request._id },
  });
};

  const openProfile = () => {

  router.push({
    pathname: "/profile",
    params: {
      id: profile?._id,
      
    }
  });
};

  if (loading) {
    return (
      <View style={[styles.container, {marginTop: 300, gap: 10}]}>
        <Image source={logo} style={{width: 120, height: 120}}/>
        <ActivityIndicator color={"#1a5b4f"} />
      </View>
    );
  }

    if (!fontsLoaded) return null;


  return (
    <View style={{ flex: 1 }}>
      <Image source={fond} style={styles.backgroundImage} />
  <Animated.View style={{opacity: headerOpacity,  flexDirection: "row", alignItems: "center", position: "relative", top: 30, paddingBottom: 15 }}>
    <Image source={logo} style={{height: 60, width: 60}}/>
    <Text style={{ fontFamily: "Montt" , fontSize: 16}}>Accueil</Text>
    </Animated.View>

<Animated.View
  style={{
    position: "absolute",
    top: 70,
    right: 15,
    zIndex: 99,
    gap: 10,
    flexDirection: "row",
    alignItems: "center",
    opacity: settingsOpacity,
  }}
>
  <TouchableOpacity  onPress={shareApp}
    accessible
  accessibilityRole="button"
  accessibilityLabel="Partager"
  accessibilityHint={`Partager l'application`}
  style={styles.button}>
    <Image source={share} style={{ height: 24, width: 24 }} />
  </TouchableOpacity>

  <TouchableOpacity onPress={() => router.push({ pathname: "/settings" })}
    accessible
  accessibilityRole="button"
  accessibilityLabel="Paramètres"
  accessibilityHint={`Accéder aux paramètres`}
  style={styles.button}>
    <Image source={settings} style={{ height: 24, width: 24 }} />
  </TouchableOpacity>

  <TouchableOpacity onPress={() => router.push({ pathname: "/messagesPro" })}
    accessible
  accessibilityRole="button"
  accessibilityLabel="Messages"
  accessibilityHint={`Accéder aux messages`}
  style={styles.button}>
    <Image source={enveloppe} style={{ height: 24, width: 24 }} />
  </TouchableOpacity>

  {unreadConversationsCount > 0 && (
    <View style={styles.inboxBadge}>
      <Text style={styles.inboxBadgeText}>
        {unreadConversationsCount}
      </Text>
    </View>
  )}

</Animated.View>
<Animated.ScrollView
  contentContainerStyle={styles.container}
  onScroll={Animated.event(
    [{ nativeEvent: { contentOffset: { y: scrollY } } }],
    { useNativeDriver: false }
  )}
  scrollEventThrottle={6}
   refreshControl={
    <RefreshControl
      refreshing={refreshing}
      onRefresh={onRefresh}
    />
  }
>      

<Animated.View
  style={{
    alignItems: "center",
    marginBottom: 20,
    width: "100%",
    paddingInline: 10,
    opacity: fadeOut,
    transform: [{ translateY }, { scale }],
  }}
>
    {coach && (
    <CoachCardPro
        coach={coach}
        firstName={profile?.name ?? ""}
        avatar={profile?.profileImage?.url ?? defaultAvatar}
        unreadMessagesCount={unreadMessagesCount}
        onAction={(action) => {
            if (!action) return;

            switch (action.type) {

                case "profile":
                    router.push("/profilePro");
                    break;

            }
        }}
    />
)}


</Animated.View>


<View style={styles.pickerWrapper}>
  <TouchableOpacity
    style={styles.pickerButton}
    onPress={() => setPickerOpen(prev => !prev)}
    activeOpacity={0.8}
    accessible
  accessibilityRole="button"
  accessibilityLabel="Choisir une vue"
  accessibilityHint="Ouvre ou ferme la liste des options"
  accessibilityState={{ expanded: pickerOpen }}
  >
    <Text style={styles.pickerButtonText}>
      {requestViewLabels[requestView]}
    </Text>
    <Text style={styles.pickerArrow}>{pickerOpen ? "▲" : "▼"}</Text>
  </TouchableOpacity>

  {pickerOpen && (
    <View style={styles.pickerDropdown}>
      {(["requests", "deals", "completed"] as const).map(option => (
        <TouchableOpacity
          key={option}
          style={[
            styles.pickerOption,
            requestView === option && styles.pickerOptionActive
          ]}
          onPress={() => changeRequestView(option)}
          accessible
        accessibilityRole="button"
        accessibilityLabel={requestViewLabels[option]}
        accessibilityHint="Sélectionner cette vue"
        accessibilityState={{ selected: requestView === option }}
        >
          <Text
            style={[
              styles.pickerOptionText,
              requestView === option && styles.pickerOptionTextActive
            ]}
          >
            {requestViewLabels[option]}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  )}
</View>

<Text style={styles.title}>
  {requestView === "requests"
    ? "Demandes disponibles"
    : requestView === "deals"
    ? "Demandes avec accord"
    : "Demandes terminées"}
</Text>

{requestView === "requests" && (
  <View style={styles.radiusContainer}>
    <View style={styles.radiusHeader}>
      <Text style={styles.radiusTitle}>Rayon de recherche</Text>
      <Text style={styles.radiusValue}>{draftRadiusKm} km</Text>
    </View>

    <View
      style={styles.customSlider}
      onLayout={(event) => {
        const width = event.nativeEvent.layout.width - 24;

        sliderWidthRef.current = Math.max(0, width);
        setSliderWidth(width);

        const position = width * ((radiusRef.current - 1) / 99);
        sliderPosition.setValue(position);
      }}
      {...sliderPanResponder.panHandlers}
    >
      <View style={styles.sliderTrack} />

      <Animated.View
        style={[
          styles.sliderActiveTrack,
          {
            width: sliderPosition,
          },
        ]}
      />

      <Animated.View
        pointerEvents="none"
        style={[
          styles.sliderThumb,
          {
            transform: [
              {
                translateX: sliderPosition,
              },
            ],
          },
        ]}
      />
    </View>

    <View style={styles.radiusLabels}>
      <Text style={styles.radiusLimit}>1 km</Text>

      <TouchableOpacity
        onPress={() => {
  setRadiusKm(null);
  setDraftRadiusKm(25);
}}
style={[{backgroundColor: "#fff", borderRadius: 10, paddingInline: 9, paddingBlock: 8, borderColor: "#F28C28", borderWidth: 1 }, radiusKm === null && {backgroundColor: "#F28C28"}]}
      >
        <Text style={[styles.radiusReset, radiusKm === null && {color: "#fff"}]}>Toutes distances</Text>
      </TouchableOpacity>

      <Text style={styles.radiusLimit}>100 km</Text>
    </View>
  </View>
)}

      {/* 🔹 Boutons filtres */}
      {requestView === "requests" &&
      <View style={styles.filtersContainer} accessible accessibilityRole="tablist">

        <TouchableOpacity
          style={[styles.filterButton, activeFilter === "all" && styles.activeFilter]}
          onPress={() => setActiveFilter("all")}
          accessible
    accessibilityRole="button"
    accessibilityLabel="Afficher toutes les demandes"
    accessibilityState={{ selected: activeFilter === "all" }}
        >
          <Text style={[styles.filterText, activeFilter === "all" && {fontFamily: "Montt", color: "#fff"}]}>Toutes</Text>
        </TouchableOpacity>


        <TouchableOpacity
          style={[styles.filterButton, activeFilter === "skills" && styles.activeFilter]}
          onPress={() => setActiveFilter("skills")}
          accessible
    accessibilityRole="button"
    accessibilityLabel="Filtrer selon mes compétences"
    accessibilityState={{ selected: activeFilter === "skills" }}
        >
          <Text style={[styles.filterText, activeFilter === "skills" && {fontFamily: "Montt", color: "#fff"}]}>Mes compétences</Text>
        </TouchableOpacity>

        

        {categories.map(cat => (
          <TouchableOpacity
            key={cat}
            style={[styles.filterButton, activeFilter === cat && styles.activeFilter]}
            onPress={() => setActiveFilter(cat)}
            accessible
      accessibilityRole="button"
      accessibilityLabel={`Filtrer par catégorie ${cat}`}
      accessibilityHint="Appliquer ce filtre"
      accessibilityState={{ selected: activeFilter === cat }}
          >
            <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>
              <Text style={[styles.filterText, activeFilter === cat && {fontFamily: "Montt", color: "#fff"}]}>{cat}</Text>
              {hasUnreadByCategory[cat] && <View style={styles.categoryBadge} accessible accessibilityLabel="Nouveaux éléments dans cette catégorie" />}
            </View>
          </TouchableOpacity>
        ))}
      </View>
}

      {/* 🔹 Liste des demandes */}
      <View style={styles.requestsContainer}>
        {filteredRequests.length === 0 ? (
          <Text style={{fontFamily: "Londrina", fontSize: 18, marginBlock: 20}}>Aucune demande disponible</Text>
        ) : (
          visibleRequests.map(item => {
            const isMatchingSkill = skills.includes(item.category);
            const isAssignedToMe = item.assignedPros?.some(
  ap => ap.pro === profile?._id && ap.status === "active"
);
const images = item.images ?? [];

            return (
              <TouchableOpacity
    key={item._id}
    onPress={() => openRequest(item)}
    activeOpacity={0.92}
    style={{ shadowColor: "#000",
  shadowOpacity: 0.82,
  shadowRadius: 8,
  shadowOffset: {
    width: 0,
    height: 4,
  },}}
>
                    <View style={styles.card}>

    {/* HEADER */}

    <LinearGradient
        colors={["#288d7a", "#1a5b4f"]}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={styles.cardHeader}
    >

        <View style={{ flex: 1 }}>

            <Text
                style={styles.cardTitle}
                numberOfLines={2}
            >
                {item.title.slice(0,1).toUpperCase()+item.title.slice(1)}
            </Text>

            <Text style={styles.cardDate}>
                {formatRelativeDate(item.createdAt)}
            </Text>

        </View>

        <View style={styles.viewsBadge}>
            <Text style={styles.viewsText}>
                👀 {item?.views ?? 0} {item?.views === 1 ? "vue" : "vues"}
            </Text>
        </View>

    </LinearGradient>

    {/* BODY */}

    <View style={styles.cardBody}>

        <View style={styles.badgesRow}>

            <View style={styles.badge}>
              <Image source={tool} style={styles.badgeIcon} />
                <Text style={styles.badgeText}>
                    {item.category}
                </Text>
            </View>

            <View style={styles.badge}>
              <Image source={location} style={styles.badgeIcon} />
                <Text style={styles.badgeText}>
                     {item.location}
                </Text>
            </View>

            <View style={styles.badge}>
              <Image source={budget} style={styles.badgeIcon} />
                <Text style={styles.badgeText}>
                    {item.budget <= 0 ? "À définir" : item.budget + " €"}
                </Text>
            </View>

            {item.distanceKm != null && (
  <View style={styles.badge}>
    <Image source={map} style={styles.badgeIcon} />
    <Text style={styles.badgeText}>
      {item.distanceKm.toFixed(1)} km
    </Text>
  </View>
)}

        </View>

        {images.length > 0 && (
    <View style={styles.thumbRow}>
        {images.slice(0,4).map((img,index)=>(
            <Image
                key={index}
                source={{ uri: img.url }}
                style={styles.thumb}
            />
        ))}
    </View>
)}

        {(isAssignedToMe || isMatchingSkill) && (

            <View style={styles.infoBadges}>

                {isAssignedToMe && (

                    <View style={styles.acceptedBadge}>
                        <Text style={styles.acceptedText}>
                            🤝 Accord conclu
                        </Text>
                    </View>

                )}

                {isMatchingSkill && (

                    <View style={styles.skillBadge}>
                        <Text style={styles.skillText}>
                            ✔ Correspond à vos compétences
                        </Text>
                    </View>

                )}

            </View>

        )}

        <View style={styles.footer}>

            <View>

                <View
                    style={[
                        styles.statusBadge,
                        {
                            backgroundColor:
                                item.status==="open"
                                    ? "#dff8e8"
                                    : item.status==="in_progress"
                                    ? "#fff4d6"
                                    : "#dcecff"
                        }
                    ]}
                >

                    <Text
                        style={{
                            color:
                                item.status==="open"
                                    ? "#1d8d4a"
                                    : item.status==="in_progress"
                                    ? "#c08b00"
                                    : "#2d72d9",
                            fontFamily:"Montt"
                        }}
                    >
                        {item.status==="open"
                            ? "🟢 Ouvert"
                            : item.status==="in_progress"
                            ? "🟡 En cours"
                            : "🔵 Terminé"}
                    </Text>

                </View>

            </View>

            <View style={{flexDirection:"row",alignItems:"center"}}>

                {item.hasUnread && (

                    <Animated.Image
                        source={getUnreadIcon(item.unreadType)}
                        style={[
                            styles.unreadIcon,
                            {
                                opacity:badgeBlink,
                                marginRight:12
                            }
                        ]}
                    />

                )}

                <View style={styles.arrowButton}>

                    <Text style={styles.arrow}>
                        →
                    </Text>

                </View>

            </View>

        </View>

    </View>
    </View>

</TouchableOpacity>
            );
          })
          
        )}
        {hasMore && 
            <TouchableOpacity style={styles.loadMoreButton} onPress={() =>
               setVisibleCount(prev => prev + ITEMS_PER_PAGE)}
                activeOpacity={0.85} > 
                <LinearGradient colors={["#eaeaea", "#9b9d9d"]} style={styles.loadMoreGradient} > 
                <Text style={styles.loadMoreText}> Charger 10 demandes de plus </Text>
                 <Text style={styles.loadMoreSubText}> {visibleCount} / {filteredRequests.length} </Text>
                  </LinearGradient> 
                  </TouchableOpacity> }
      </View>

      <TouchableOpacity onPress={async () => { await logout(); router.replace("/"); }} style={{ marginTop: 20, padding: 8 }}>
        <Text style={{fontFamily: "Kanito", color: "red", fontSize: 15}}>Deconnexion</Text>
      </TouchableOpacity>
    </Animated.ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { paddingTop: 46, alignItems: "center", paddingBottom: 160},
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
  center: { flex: 1, justifyContent: "center", alignItems: "center" },
  title: { fontSize: 24, fontFamily: "Montt", marginBottom: 8 },
  avatar: { height: 90, width: 90, resizeMode: "cover", borderRadius: 45, borderWidth: 2, borderColor: "#fcfcfc" },
  profileButton: { padding: 5, borderRadius: 50, backgroundColor: "#999999", position: "absolute", bottom: 5, right: 8, borderColor: "#f5f5f5", borderWidth: 1 },
header: {
  position: "absolute",
  top: 0,
  left: 0,
  right: 0,
  height: 80,
  zIndex: 10,
  justifyContent: "flex-end",
  padding: 15,
},
  filtersContainer: { marginBottom: 15, flexWrap: "wrap", flexDirection: "row", gap: 6, justifyContent: "center" },
  filterButton: {
    paddingHorizontal: 10,
    borderWidth: 1,
    borderRadius: 20,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "#f3f3f3"

  },
  filterText: {fontFamily: "Montmed"},
  activeFilter: { backgroundColor: "#1a5b4f" },

  requestsContainer: { width: "100%", paddingHorizontal: 16, alignItems: "center" },
card:{
    width:350,
    borderRadius:22,
    overflow:"hidden",
    marginBottom:18,
    backgroundColor: "#ffffff",
 
    borderWidth: 1,
  borderColor: "#1a5b4f",
},

cardHeader:{
    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
    padding:14,
},
  cardTitle: { color: "#ffffff", fontSize: 19, marginBottom: 5, fontFamily: "Londrinak", width: "84%" },


cardBody:{
    padding:14,
},

cardDate:{
    color:"rgba(255,255,255,0.8)",
    fontFamily:"Montmed",
    marginTop:5,
        fontSize:12,

},

viewsBadge:{
    backgroundColor:"rgba(255,255,255,0.18)",
    padding: 8,
    borderRadius:18,
    borderWidth: 1,
    borderColor: "rgba(255, 255, 255, 0.1)"
    
},

viewsText:{
    color:"#fff",
    fontFamily:"Mont",
    fontSize: 12
},

badgesRow:{
    flexDirection:"row",
    flexWrap:"wrap",
    gap:12,

},

badge:{
    backgroundColor:"#e5f3ee",
    borderRadius:18,
    paddingHorizontal:10,
    paddingVertical:8,
    borderColor: "#1a5b4f36",
    borderWidth: 1,
    
    flexDirection: "row",
      alignItems: "center",
      gap: 7

},
badgeIcon: {
  height: 19,
  width: 19

},

badgeText:{
    color:"#1a5b4f",
    fontFamily:"Montt",
    fontSize: 13
},

infoBadges:{
    marginTop:16,
    gap:8,
},

footer:{
    marginTop:14,
    borderTopWidth:1,
    borderTopColor:"#ececec",
    paddingTop:14,

    flexDirection:"row",
    justifyContent:"space-between",
    alignItems:"center",
},

statusBadge:{
    paddingHorizontal:14,
    paddingVertical:8,
    borderRadius:18,
   
},

arrowButton:{
    width:38,
    height:38,
    borderRadius:19,
    backgroundColor:"#1a5b4f",

    justifyContent:"center",
    alignItems:"center",
    
},

arrow:{
    color:"#fff",
    fontSize:22,
    fontFamily:"Montt",
},

acceptedText:{
    fontFamily:"Montt",
    color:"#7a5a00",
},

skillText:{
    fontFamily:"Montt",
    color:"#1a5b4f",
},
  skillBadge: { margin: 4, backgroundColor: "#e2db1c", padding: 8, borderRadius: 12, alignItems: "center" },
  acceptedBadge: { margin: 5, backgroundColor: "#ffeeba", padding: 8, borderRadius: 8, alignItems: "center" },

  messageBadge: { width: 16, height: 16, borderRadius: 8, backgroundColor: "red", alignSelf: "flex-end", marginInline: 12 },
  categoryBadge: { width: 10, height: 10, borderRadius: 5, backgroundColor: "red", marginLeft: 4 },
  pickerWrapper: {
  width: "90%",
  marginBottom: 10,
  zIndex: 50,
},

pickerButton: {
  borderWidth: 1,
  borderColor: "#1a5b4f",
  borderRadius: 12,
  paddingHorizontal: 14,
  paddingVertical: 12,
  backgroundColor: "#fff",
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
},

pickerButtonText: {
  fontFamily: "Montt",
  fontSize: 15,
  color: "#333",
},

pickerArrow: {
  fontSize: 16,
  color: "#1a5b4f",
  fontFamily: "Montt",
},

pickerDropdown: {
  marginTop: 6,
  backgroundColor: "#fff",
  borderWidth: 1,
  borderColor: "#d6d6d6",
  borderRadius: 12,
  overflow: "hidden",
},

pickerOption: {
  paddingHorizontal: 14,
  paddingVertical: 12,
  borderBottomWidth: 1,
  borderBottomColor: "#ececec",
},

pickerOptionActive: {
  backgroundColor: "#eef8ee",
},

pickerOptionText: {
  fontFamily: "Mont",
  color: "#333",
},

pickerOptionTextActive: {
  fontFamily: "Montt",
  color: "#1a5b4f",
},
thumbRow: {
  flexDirection: "row",
  flexWrap: "wrap",
  gap: 8,
  marginTop: 15
},

thumb: {
  width: 46,
  height: 46,
  borderRadius: 8,
  backgroundColor: "#ddd",
  borderWidth: 1,
  borderColor: "#d6d6d6",
},
unreadIcon: {
  width: 24,
  height: 24,
  alignSelf: "flex-end",
  marginRight: 12,
},
loadMoreButton: { width: "100%", alignItems: "center", marginTop: 8, marginBottom: 20, shadowColor: "#000", shadowOpacity: 0.95, shadowRadius: 8, shadowOffset: { width: 0, height: 4 }, elevation: 4, },
 loadMoreGradient: { width: 280, borderRadius: 20, paddingVertical: 10, alignItems: "center", justifyContent: "center" },
  loadMoreText: { color: "#5c5c5c", fontFamily: "Londrinak", fontSize: 15, },
   loadMoreSubText: { color: "#1a5b4f", fontFamily: "Mont", fontSize: 12, marginTop: 2, },
   button: {
  backgroundColor: "#2c95f0",
   padding: 8,
    borderRadius: 40,
     shadowColor: "#063864",
      shadowOpacity: 0.92,
       shadowRadius: 2,
        shadowOffset: { width: 0, height: 0,},

  elevation: 6,
},
radiusContainer: {
  backgroundColor: "#FFFFFF",
  padding: 12,
  borderRadius: 14,
  marginHorizontal: 16,
  marginVertical: 8,
  width: "96%",
  borderColor: "#1a5b4f84",
  borderWidth: 1
},

radiusHeader: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
},

radiusTitle: {
  fontSize: 15,
  fontFamily: "Montt",
  color: "#222",
},

radiusValue: {
  fontSize: 15,
  fontFamily: "Montt",
  color: "#F28C28",
},



radiusLabels: {
  flexDirection: "row",
  justifyContent: "space-between",
  alignItems: "center",
},

radiusLimit: {
  fontSize: 12,
  color: "#888",
  fontFamily: "Mont"
},

radiusReset: {
  fontSize: 12,
  fontFamily: "Montt",
  color: "#F28C28"
},
customSlider: {
  height: 40,
  justifyContent: "center",
  marginTop: 15,
  marginBottom: 5,
},

sliderTrack: {
  position: "absolute",
  left: 12,
  right: 12,
  height: 6,
  borderRadius: 10,
  backgroundColor: "#D9D9D9",
},

sliderActiveTrack: {
  position: "absolute",
  left: 12,
  height: 6,
  borderRadius: 10,
  backgroundColor: "#F28C28",
},

sliderThumb: {
  position: "absolute",
  left: 0,
  width: 24,
  height: 24,
  borderRadius: 12,
  backgroundColor: "#F28C28",
  borderWidth: 3,
  borderColor: "#FFFFFF",
  elevation: 3,
  shadowColor: "#000",
  shadowOpacity: 0.2,
  shadowRadius: 3,
  shadowOffset: { width: 0, height: 2 },
},
inboxButton: {
  width: "94%",
  backgroundColor: "#1a5b4f",
  borderRadius: 18,
  padding: 16,
  marginBottom: 20,
  flexDirection: "row",
  alignItems: "center",
  justifyContent: "space-between",
},

inboxTitle: {
  color: "#fff",
  fontFamily: "Montt",
  fontSize: 17,
},

inboxSubtitle: {
  color: "#e0efeb",
  fontFamily: "Mont",
  fontSize: 11,
  marginTop: 4,
},

inboxBadge: {
  backgroundColor: "red",
  borderRadius: 15,
  minWidth: 20,
  height: 20,
  alignItems: "center",
  justifyContent: "center",
  paddingHorizontal: 6,
  position: "absolute",
  right: 20,
  top: 24
},

inboxBadgeText: {
  color: "#fff",
  fontFamily: "Montt",
},

inboxArrow: {
  color: "#fff",
  fontSize: 25,
  fontFamily: "Montt",
},
});