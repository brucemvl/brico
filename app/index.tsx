import { useFonts } from "expo-font";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import { useContext, useEffect, useRef } from "react";
import {
  Animated,
  Dimensions,
  Image,
  StyleSheet,
  Text,
  TouchableWithoutFeedback,
  View,
} from "react-native";

import logo from "../assets/briconnect3.png";
import { AuthContext } from "../context/AuthContext";

const { width } = Dimensions.get("window");

export default function Welcome() {
  const router = useRouter();
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error("AuthContext non fourni");
  }

  const { user, loading } = context;

  const [fontsLoaded] = useFonts({
    Londrina: require("../assets/fonts/Londrina/LondrinaSolid-Regular.ttf"),
    Londrinak: require("../assets/fonts/Londrina/LondrinaSolid-Black.ttf"),
    Mont: require("../assets/fonts/Montserrat/Montserrat-Regular.ttf"),
    Montmed: require("../assets/fonts/Montserrat/Montserrat-Medium.ttf"),
    Montt: require("../assets/fonts/Montserrat/Montserrat-Bold.ttf"),
    Kanit: require("../assets/fonts/Kanit/Kanit-Regular.ttf"),
    Kanitt: require("../assets/fonts/Kanit/Kanit-Bold.ttf"),
    Kanito: require("../assets/fonts/Kanit/Kanit-Medium.ttf"),
  });

  // Redirection automatique si l'utilisateur est connecté
  useEffect(() => {
    if (!loading && user) {
      if (user.role === "pro" && !user.onboardingCompleted) {
        router.replace("/onboardingPro");
      } else {
        router.replace(
          user.role === "pro" ? "/homePro" : "/homeClient"
        );
      }
    }
  }, [user, loading, router]);

  // Animations d'entrée
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.timing(slideAnim, {
        toValue: 0,
        duration: 800,
        useNativeDriver: true,
      }),
    ]).start();
  }, [fadeAnim, slideAnim]);

  // Animation des boutons
  const createButtonAnim = () => {
    const scale = new Animated.Value(1);

    const onPressIn = () => {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

      Animated.spring(scale, {
        toValue: 0.97,
        speed: 25,
        useNativeDriver: true,
      }).start();
    };

    const onPressOut = () => {
      Animated.spring(scale, {
        toValue: 1,
        speed: 25,
        useNativeDriver: true,
      }).start();
    };

    return { scale, onPressIn, onPressOut };
  };

  const clientAnim = useRef(createButtonAnim()).current;
  const proAnim = useRef(createButtonAnim()).current;

  if (loading || !fontsLoaded) return null;

  return (
    <LinearGradient
      colors={["#2C5364", "#203A43", "#0F2027"]}
      style={styles.gradient}
    >
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        {/* Logo */}
        <View style={styles.logoContainer}>
          <Image
            source={logo}
            style={styles.logo}
            resizeMode="contain"
          />
        </View>

        {/* Texte d'accueil */}
        <Text style={styles.title}>
          Bienvenue sur Briconnect
        </Text>

        <Text style={styles.subtitle}>
          Trouvez le bon professionnel{"\n"}
          en quelques secondes.
        </Text>

        <Text style={styles.choice}>
          Comment souhaitez-vous utiliser Briconnect ?
        </Text>

        {/* Bouton Client */}
        <TouchableWithoutFeedback
          onPress={() =>
            router.push({
              pathname: "/login",
              params: { role: "client" },
            })
          }
          onPressIn={clientAnim.onPressIn}
          onPressOut={clientAnim.onPressOut}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Besoin d’un bricoleur"
          accessibilityHint="Aller vers la connexion en tant que client"
        >
          <Animated.View
            style={[
              styles.buttonWrapper,
              { transform: [{ scale: clientAnim.scale }] },
            ]}
          >
            <LinearGradient
              colors={["#168BFF", "#0051FF"]}
              style={styles.button}
            >
              <Text style={styles.buttonTitle}>
                Besoin d’un bricoleur ?
              </Text>
              <Text style={styles.buttonSubtitle}>
                Je recherche un professionnel
              </Text>
            </LinearGradient>
          </Animated.View>
        </TouchableWithoutFeedback>

        {/* Bouton Professionnel */}
        <TouchableWithoutFeedback
          onPress={() =>
            router.push({
              pathname: "/login",
              params: { role: "pro" },
            })
          }
          onPressIn={proAnim.onPressIn}
          onPressOut={proAnim.onPressOut}
          accessible
          accessibilityRole="button"
          accessibilityLabel="Je propose mes services"
          accessibilityHint="Aller vers la connexion en tant que professionnel"
        >
          <Animated.View
            style={[
              styles.buttonWrapper,
              { transform: [{ scale: proAnim.scale }] },
            ]}
          >
            <LinearGradient
              colors={["#34C759", "#0BA360"]}
              style={styles.button}
            >
              <Text style={styles.buttonTitle}>
                Je propose mes services
              </Text>
              <Text style={styles.buttonSubtitle}>
                Je suis un professionnel
              </Text>
            </LinearGradient>
          </Animated.View>
        </TouchableWithoutFeedback>

        <Text style={styles.footer}>
          Votre projet mérite le bon professionnel.
        </Text>
      </Animated.View>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  gradient: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 24,
  },

  content: {
    width: "100%",
    alignItems: "center",
  },

  logoContainer: {
    width: 155,
    height: 155,
    borderRadius: 78,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 28,
    elevation: 10,
    shadowColor: "#000",
    shadowOpacity: 0.2,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 5 },
  },

  logo: {
    width: 145,
    height: 145,
    borderRadius: 73,
  },

  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontFamily: "Montt",
    textAlign: "center",
    marginBottom: 12,
  },

  subtitle: {
    color: "rgba(255,255,255,0.82)",
    textAlign: "center",
    fontSize: 19,
    lineHeight: 29,
    fontFamily: "Londrina",
    marginBottom: 38,
  },

  choice: {
    color: "#FFFFFF",
    fontSize: 13,
    fontFamily: "Montmed",
    textAlign: "center",
    marginBottom: 20,
  },

  buttonWrapper: {
    width: Math.min(width - 48, 340),
    marginBottom: 18,
    borderRadius: 22,
    shadowColor: "#000",
    shadowOpacity: 0.25,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 8,
  },

  button: {
    minHeight: 82,
    paddingVertical: 17,
    paddingHorizontal: 15,
    borderRadius: 22,
    alignItems: "center",
    justifyContent: "center",
  },

  buttonTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Montt",
    textAlign: "center",
  },

  buttonSubtitle: {
    color: "rgba(255,255,255,0.85)",
    fontSize: 11,
    fontFamily: "Mont",
    marginTop: 5,
    textAlign: "center",
  },

  footer: {
    color: "rgba(255,255,255,0.55)",
    fontSize: 11,
    fontFamily: "Mont",
    textAlign: "center",
    marginTop: 22,
  },
});