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

type Strength = {
  icon: string;
  title: string;
  description: string;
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

    strengths: Strength[];

    improvements: Improvement[];

    action?: CoachAction;
};




type Props = {
    coach: Coach;
    firstName: string;
    avatar: string;
    unreadMessagesCount: number;

    onAction?: (action: CoachAction) => void;
};

export default function CoachCardPro({

    coach,
    firstName,
    avatar,
    unreadMessagesCount,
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

    const [currentStrength, setCurrentStrength] = useState(0);

const strengthOpacity = useRef(new Animated.Value(1)).current;
const strengthTranslateX = useRef(new Animated.Value(0)).current;

useEffect(() => {
  if (coach.strengths.length <= 1) return;

  const interval = setInterval(() => {
    Animated.parallel([
      Animated.timing(strengthOpacity, {
        toValue: 0,
        duration: 250,
        useNativeDriver: true,
      }),
      Animated.timing(strengthTranslateX, {
        toValue: -10,
        duration: 250,
        useNativeDriver: true,
      }),
    ]).start(() => {
      setCurrentStrength(
        prev => (prev + 1) % coach.strengths.length
      );

      strengthTranslateX.setValue(10);

      Animated.parallel([
        Animated.timing(strengthOpacity, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(strengthTranslateX, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
      ]).start();
    });
  }, 4000);

  return () => clearInterval(interval);
}, [coach.strengths]);

const strength =
  coach.strengths.length > 0
    ? coach.strengths[currentStrength]
    : null;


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

    const tip = coach.improvements[currentTip];


    return (

        <LinearGradient
            colors={["#30a590", "#1a5b4f"]}
            style={styles.container}

        >

            <View style={styles.headerContainer}>
  <View style={styles.headerTextContainer}>
    <Text style={styles.headerSmall}>VOTRE ESPACE PROFESSIONNEL</Text>
    <Text style={styles.header}>
      Bonjour {firstName} 👋
    </Text>
    <Text style={styles.headerSubtitle}>
      Voici votre bilan
    </Text>
  </View>

  <View style={styles.avatarContainer}>
    <Image
      source={{ uri: avatar }}
      style={styles.avatar}
    />

    <TouchableOpacity
      onPress={() => router.push({ pathname: "/profilePro" })}
      style={styles.profileButton}
      accessibilityRole="button"
      accessibilityLabel="Modifier mon profil"
    >
      <Text style={{fontFamily: "Mont", color: "#fff", fontSize: 12}}>Modifier profil</Text>
    </TouchableOpacity>
  </View>
</View>

            {unreadMessagesCount > 0 && (
  <View
    style={styles.unreadMessagesBanner}
    accessibilityRole="summary"
    accessibilityLabel={`${unreadMessagesCount} demandes avec des messages non lus`}
  >
    <View style={styles.unreadMessagesIcon}>
      <Text style={styles.unreadMessagesIconText}>✉</Text>
    </View>

    <View style={{ flex: 1 }}>
      <Text style={styles.unreadMessagesTitle}>
        Nouveaux messages
      </Text>

      <Text style={styles.unreadMessagesSubtitle}>
        {unreadMessagesCount === 1
          ? "Un échange attend votre réponse."
          : `${unreadMessagesCount} demandes attendent votre réponse.`}
      </Text>
    </View>

    <Animated.View style={[styles.unreadMessagesCount, {opacity: badgeBlink}]}>
      <Text style={styles.unreadMessagesCountText}>
        {unreadMessagesCount}
      </Text>
    </Animated.View>
  </View>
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

                    

                    {coach.strengths.length > 0 && (
  <View style={styles.section}>
    <Text style={styles.sectionTitle}>
      Ce qui est déjà bien
    </Text>

    <Animated.View
      style={[
        styles.tipCard,
        {
          opacity: strengthOpacity,
          transform: [{ translateX: strengthTranslateX }],
        },
      ]}
    >
      <Text style={styles.tipIcon}>
        {strength?.icon}
      </Text>

      <View style={{ flex: 1 }}>
        <Text style={styles.tipTitle}>
          {strength?.title}
        </Text>

        <Text style={styles.tipDescription}>
          {strength?.description}
        </Text>
      </View>
    </Animated.View>

    <View style={styles.pagination}>
      {coach.strengths.map((_, index) => (
        <View
          key={index}
          style={[
            styles.dot,
            index === currentStrength && styles.activeDot,
          ]}
        />
      ))}
    </View>
  </View>
)}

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

            <View style={styles.actionContainer}>

    {tip?.action ? (

        <TouchableOpacity
            style={styles.button}
            onPress={() => onAction?.(tip.action!)}
            activeOpacity={0.8}
        >
            <Text style={styles.buttonText}>
                {tip.action.label}
            </Text>
        </TouchableOpacity>

    ) : (

        <View style={styles.buttonPlaceholder} />

    )}

</View>

        </LinearGradient>

    );

}

const styles = StyleSheet.create({
  container: {
    width: "96%",
    borderRadius: 28,
    padding: 14,
    backgroundColor: "#145447",
    shadowColor: "#092f27",
    shadowOpacity: 0.25,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 8 },
    elevation: 9,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.16)",
  },

  headerContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 22,
  },

  headerTextContainer: {
    flex: 1,
  },

  headerSmall: {
    color: "#a9d9cc",
    fontFamily: "Mont",
    fontSize: 10,
    letterSpacing: 1.4,
    marginBottom: 5,
  },

  header: {
    color: "#fff",
    fontFamily: "Montt",
    fontSize: 22,
  },

  headerSubtitle: {
    color: "rgba(255,255,255,0.7)",
    fontFamily: "Mont",
    fontSize: 12,
    marginTop: 4,
  },

  avatarContainer: {
    
    gap: 4,
    alignItems: "center"
  },

  avatar: {
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 2,
    borderColor: "#b5e6d7",
  },

  profileButton: {
    paddingBlock: 4,
    paddingInline: 6,
    borderRadius: 14,
    backgroundColor: "#ffffff37",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#ffffff7f",
  },

  editIcon: {
    width: 14,
    height: 14,
  },

  scoreRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 15,
    backgroundColor: "rgba(255,255,255,0.10)",
    borderRadius: 22,
    padding: 12,
    marginBottom: 18,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.13)",
  },

  level: {
    color: "#c5f5e5",
    fontFamily: "Montt",
    fontSize: 13,
    marginTop: 5,
    textAlign: "center",
  },

  title: {
    color: "#fff",
    fontFamily: "Montt",
    fontSize: 18,
    lineHeight: 24,
  },

  subtitle: {
    color: "rgba(255,255,255,0.78)",
    fontFamily: "Mont",
    fontSize: 13,
    marginTop: 6,
    lineHeight: 19,
  },

  section: {
    marginTop: 15,
  },

  sectionTitle: {
    color: "#fff",
    fontFamily: "Montt",
    fontSize: 16,
    marginBottom: 9,
  },

  tipCard: {
    backgroundColor: "rgba(255,255,255,0.12)",
    borderRadius: 18,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    minHeight: 115,
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.17)",
  },

  tipIcon: {
    fontSize: 30,
    width: 43,
    textAlign: "center",
  },

  tipTitle: {
    color: "#fff",
    fontFamily: "Montt",
    fontSize: 15,
    marginBottom: 5,
  },

  tipDescription: {
    color: "rgba(255,255,255,0.82)",
    fontFamily: "Mont",
    fontSize: 12,
    lineHeight: 18,
  },

  pagination: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 12,
    gap: 7,
  },

  dot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.3)",
  },

  activeDot: {
    width: 20,
    backgroundColor: "#fff",
  },

  actionContainer: {
    marginTop: 18,
    minHeight: 52,
    justifyContent: "center",
  },

  button: {
    backgroundColor: "#fff",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 16,
    height: 49,
    shadowColor: "#000",
    shadowOpacity: 0.12,
    shadowRadius: 5,
    elevation: 3,
  },

  buttonText: {
    color: "#145447",
    fontFamily: "Montt",
    fontSize: 14,
  },

  buttonPlaceholder: {
    height: 49,
    opacity: 0,
  },

  unreadMessagesBanner: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    backgroundColor: "#fff",
    borderRadius: 17,
    padding: 12,
    marginBottom: 17,
    borderWidth: 1,
    borderColor: "#d8eee7",
  },

  unreadMessagesIcon: {
    width: 42,
    height: 42,
    borderRadius: 14,
    backgroundColor: "#e3f5ef",
    alignItems: "center",
    justifyContent: "center",
  },

  unreadMessagesIconText: {
    color: "#1a5b4f",
    fontSize: 22,
  },

  unreadMessagesTitle: {
    fontFamily: "Montt",
    fontSize: 14,
    color: "#145447",
  },

  unreadMessagesSubtitle: {
    fontFamily: "Mont",
    fontSize: 11,
    color: "#64748b",
    marginTop: 3,
  },

  unreadMessagesCount: {
    minWidth: 29,
    height: 29,
    paddingHorizontal: 8,
    borderRadius: 15,
    backgroundColor: "#e5484d",
    alignItems: "center",
    justifyContent: "center",
  },

  unreadMessagesCountText: {
    color: "#fff",
    fontFamily: "Montt",
    fontSize: 13,
  },
});