import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from 'expo-router';
import React, { useEffect, useRef, useState } from "react";
import {
    Animated,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from "react-native";
import ScoreRing from "./scoreRing";

type CoachAction = {
    type: string;
    requestId?: string;
    label: string;
};

type Improvement = {
    priority: number;
    icon: string;
    title: string;
    description: string;
    action?: CoachAction;
};

type Coach = {
    score: number;
    level: string;
    title: string;
    subtitle: string;

    strengths: {
        icon: string;
        text: string;
    }[];

    improvements: Improvement[];

    action?: CoachAction;
};

type UnreadRequest = {
  _id: string;
  title: string;
  hasUnread: boolean;
  unreadType?: "message" | "deal" | "update";
};



type Props = {
    coach: Coach;
    firstName: string;
    avatar: string;
unreadRequests?: UnreadRequest[];
    onAction?: (action: CoachAction) => void;
};

export default function CoachCard({

    coach,
    firstName,
    avatar,
    unreadRequests = [],
    onAction

}: Props) {

    const progressColor =
        coach.score >= 90
            ? "#23c34b"
            : coach.score >= 75
                ? "#1aa425"
                : coach.score >= 60
                    ? "#FFB800"
                    : "#FF6B6B";

    const router = useRouter();

    const opacity = useRef(new Animated.Value(1)).current;

    const [currentTip, setCurrentTip] = useState(0);

    const translateX = useRef(new Animated.Value(0)).current;

    const badgeBlink = React.useRef(new Animated.Value(1)).current;
    
      useEffect(() => {
        Animated.loop(
          Animated.sequence([
            Animated.timing(badgeBlink, {
              toValue: 0,
              duration: 200,
              useNativeDriver: true,
            }),
            Animated.timing(badgeBlink, {
              toValue: 1,
              duration: 1300,
              useNativeDriver: true,
            }),
          ])
        ).start();
      }, [badgeBlink]);


    useEffect(() => {

        if (coach.improvements.length <= 1)
            return;

        const interval = setInterval(() => {

            Animated.parallel([
                Animated.timing(opacity, {
                    toValue: 0,
                    duration: 250,
                    useNativeDriver: true,
                }),
                Animated.timing(translateX, {
                    toValue: -10,
                    duration: 250,
                    useNativeDriver: true,
                }),
            ]).start(() => {

                setCurrentTip(prev => (prev + 1) % coach.improvements.length);

                translateX.setValue(10);

                Animated.parallel([
                    Animated.timing(opacity, {
                        toValue: 1,
                        duration: 250,
                        useNativeDriver: true,
                    }),
                    Animated.timing(translateX, {
                        toValue: 0,
                        duration: 250,
                        useNativeDriver: true,
                    }),
                ]).start();

            });

        }, 4000);

        return () => clearInterval(interval);

    }, [coach.improvements]);

    const tip = coach.improvements[currentTip] ?? null;

    const unreadMessagesCount = unreadRequests.filter(
  (request) => request.unreadType === "message"
).length;

const unreadDealsCount = unreadRequests.filter(
  (request) => request.unreadType === "deal"
).length;

const firstUnreadRequest = unreadRequests[0];


    return (

        <LinearGradient
            colors={["#30a590", "#1a5b4f"]}
            style={styles.container}

        >

            <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 5 }}>
                <Text style={styles.header}>
                    Bonjour {firstName}
                </Text>
                <View style={{alignItems: "center", gap: 5}}>
                <Image source={{ uri: avatar }} style={{ width: 70, height: 70, borderRadius: 35, marginRight: 5 }} />
                <TouchableOpacity
                    onPress={() => router.push({ pathname: "/profileClient" })}
                    style={styles.profileButton}
                    accessible
                    accessibilityRole="button"
                    accessibilityLabel="Modifier profl"
                    accessibilityHint={`Modifier mon profil`}
                >
                    <Text style={{fontSize: 11, color: "#fff", fontFamily: "Mont"}}>Modifier profil</Text>
                </TouchableOpacity>
                </View>
            </View>

            {unreadRequests.length > 0 && (
  <TouchableOpacity
    style={styles.unreadBanner}
    activeOpacity={0.85}
    onPress={() => {
      if (firstUnreadRequest) {
        onAction?.({
          type: "conversation",
          requestId: firstUnreadRequest._id,
          label: "Lire les messages",
        });
      }
    }}
    accessibilityRole="button"
    accessibilityLabel="Ouvrir les nouveaux messages et propositions"
  >
    <View style={styles.unreadMessageIcon}>
      <Text style={{ fontSize: 23 }}>
        {unreadMessagesCount > 0 ? "💬" : "🤝"}
      </Text>
    </View>

    <View style={{ flex: 1 }}>
      <Text style={styles.unreadBannerTitle}>
        {unreadMessagesCount > 0
          ? "Nouveaux messages"
          : "Nouvelles propositions"}
      </Text>

      <Text style={styles.unreadBannerSubtitle}>
        {[
          unreadMessagesCount > 0
            ? `${unreadMessagesCount} demande avec des messages`
            : null,
          unreadDealsCount > 0
            ? `${unreadDealsCount} demande avec des offres`
            : null,
        ]
          .filter(Boolean)
          .join(" · ")}
      </Text>

      <Text style={styles.unreadBannerLink}>
        Consulter maintenant →
      </Text>
    </View>

    <Animated.View style={[styles.unreadCount, {opacity: badgeBlink}]}>
      <Text style={styles.unreadCountText}>
        {unreadRequests.length}
      </Text>
    </Animated.View>
  </TouchableOpacity>
)}

            <View style={styles.scoreRow}>

                <View style={{ alignItems: "center", gap: 5 }}>
                    <ScoreRing
                        score={coach.score}
                        color={progressColor}
                    />
                    <Text style={styles.level}>
                        {coach.level}
                    </Text>
                </View>

                <View style={{ flex: 1 }}>


                    <Text style={styles.title}>
                        {coach.title}
                    </Text>

                    <Text style={styles.subtitle}>
                        {coach.subtitle}
                    </Text>

                </View>

            </View>

            {coach.strengths.length > 0 && (

                <View style={styles.section}>

                    <Text style={styles.sectionTitle}>
                        Ce qui est déjà bien
                    </Text>

                    {coach.strengths.map((item, index) => (

                        <Text
                            key={index}
                            style={styles.goodItem}
                        >

                            {item.icon} {item.text}

                        </Text>

                    ))}

                </View>

            )}

            {coach.improvements.length > 0 && (

                <View style={styles.section}>

                    <Text style={styles.sectionTitle}>

                        À améliorer

                    </Text>


                    <Animated.View
                        style={[
                            styles.tipCard,
                            {
                                opacity,
                                transform: [{ translateX }],
                            },
                        ]}
                    >

                        <Text style={styles.tipIcon}>
                            {tip.icon}
                        </Text>

                        <View style={{ flex: 1 }}>
                            <Text style={styles.tipTitle}>
                                {tip.title}
                            </Text>
                            <Text style={styles.tipDescription}>
                                {tip.description}
                            </Text>
                        </View>
                    </Animated.View>

                    <View style={styles.pagination}>
                        {coach.improvements.map((_, index) => (
                            <View
                                key={index}
                                style={[
                                    styles.dot,
                                    index === currentTip && styles.activeDot,
                                ]}
                            />
                        ))}
                    </View>

                </View>

            )}

            {tip?.action && (

                <TouchableOpacity
                    style={styles.button}
                    onPress={() => {
                        if (tip?.action) {
                            onAction?.(tip.action);
                        }
                    }}
                >

                    <Text style={styles.buttonText}>
                        {tip.action.label}
                    </Text>

                </TouchableOpacity>

            )}

        </LinearGradient>

    );

}

const styles = StyleSheet.create({

    container: {
        width: "96%",
        borderRadius: 30,
        padding: 16,
        shadowColor: "#000",
        shadowOpacity: 0.15,
        shadowRadius: 18,
        shadowOffset: {
            width: 0,
            height: 8
        },
        elevation: 10,
        
    },

    header: {
        color: "#fff",
        fontFamily: "Londrinak",
        fontSize: 24,
        marginBottom: 22,
        width: "70%",
        letterSpacing: 0.5
    },

    scoreRow: {
        flexDirection: "row",
        alignItems: "center",
        marginBottom: 25,
        gap: 10
    },

    score: {
        color: "#fff",
        fontFamily: "Montt",
        fontSize: 30
    },

    over100: {
        color: "rgba(255,255,255,0.8)",
        fontFamily: "Mont",
        fontSize: 13
    },

    level: {
        color: "#E6FFF8",
        fontFamily: "Montt",
        fontSize: 15,
        marginBottom: 4
    },

    title: {
        color: "#fff",
        fontFamily: "Montt",
        fontSize: 18
    },

    subtitle: {
        color: "rgba(255,255,255,0.9)",
        fontFamily: "Mont",
        marginTop: 6,
        lineHeight: 20
    },

    section: {
        marginTop: 10
    },

    sectionTitle: {
        color: "#fff",
        fontFamily: "Montt",
        fontSize: 16,
        marginBottom: 12,
    },

    goodItem: {
        color: "#E8FFF8",
        fontFamily: "Mont",
        fontSize: 14,
        marginBottom: 8,
        lineHeight: 22,
    },

    badItem: {

        color: "#FFE6B0",

        fontFamily: "Mont",

        marginBottom: 7,

        fontSize: 14

    },

    button: {
        marginTop: 18,
        backgroundColor: "#fff",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: 25,
        height: 48,
    },

    buttonText: {
        color: "#1a5b4f",
        fontFamily: "Montt",
        fontSize: 15,
    },
    profileButton: { padding: 5, borderRadius: 50, backgroundColor: "#c9c9c96c", borderColor: "#f5f5f5cd", borderWidth: 1 },

    tipCard: {
        marginTop: 10,
        backgroundColor: "rgba(255,255,255,0.12)",
        borderRadius: 18,
        padding: 16,
        flexDirection: "row",
        alignItems: "center",
        gap: 14,
        minHeight: 95,
        borderWidth: 1,
        borderColor: "rgba(255,255,255,0.15)",
        height: 160
    },

    tipIcon: {
        fontSize: 34,
        width: 48,
        textAlign: "center",
    },

    tipTitle: {
        color: "#fff",
        fontFamily: "Montt",
        fontSize: 17,
        marginBottom: 5,
    },

    tipDescription: {
        color: "rgba(255,255,255,0.88)",
        fontFamily: "Mont",
        fontSize: 14,
        lineHeight: 20,
    },
    pagination: {
        flexDirection: "row",
        justifyContent: "center",
        alignItems: "center",
        marginTop: 14,
        gap: 8,
    },

    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: "rgba(255,255,255,0.2)",
    },
    activeDot: {
        width: 18,
        backgroundColor: "#fff",
        transform: [{ scale: 1.1 }],
    },

    unreadBanner: {
  flexDirection: "row",
  alignItems: "center",
  gap: 12,
  padding: 13,
  marginBottom: 16,
  borderRadius: 18,
  backgroundColor: "rgba(255,255,255,0.15)",
  borderWidth: 1,
  borderColor: "rgba(255,255,255,0.35)",
  marginTop: 10
},

unreadMessageIcon: {
  width: 44,
  height: 44,
  borderRadius: 14,
  backgroundColor: "#ffffff",
  alignItems: "center",
  justifyContent: "center",
},

unreadBannerTitle: {
  color: "#FFFFFF",
  fontFamily: "Montt",
  fontSize: 15,
},

unreadBannerSubtitle: {
  color: "rgba(255,255,255,0.9)",
  fontFamily: "Mont",
  fontSize: 11,
  marginTop: 4,
  lineHeight: 16,
},

unreadBannerLink: {
  color: "#FFFFFF",
  fontFamily: "Montt",
  fontSize: 12,
  marginTop: 7,
},

unreadCount: {
  minWidth: 28,
  height: 28,
  paddingHorizontal: 7,
  borderRadius: 14,
  backgroundColor: "#ca3131",
  alignItems: "center",
  justifyContent: "center",
},
unreadCountText: {
  color: "#ffffff",
  fontFamily: "Montt",
  fontSize: 13,
},
});