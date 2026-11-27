import { useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    Image,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity
} from "react-native";
import logo from "../assets/briconnectICON.png";

const API_URL = "https://brico-8fih.onrender.com/api";

export default function ForgotPassword() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSendCode = async () => {
    const normalizedEmail = email.trim().toLowerCase();

    if (!normalizedEmail) {
      Alert.alert("Attention", "Veuillez saisir votre adresse e-mail.");
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/forgot-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email: normalizedEmail,
          }),
        }
      );

      const responseText = await response.text();

console.log("STATUS :", response.status);
console.log("RÉPONSE SERVEUR :", responseText);

let data;

try {
  data = JSON.parse(responseText);
} catch {
  throw new Error(
    "Le serveur a renvoyé une réponse HTML au lieu du JSON. Vérifie les routes backend et les logs Render."
  );
}

      if (!response.ok) {
        throw new Error(data.message || "Une erreur est survenue.");
      }

      Alert.alert(
        "Vérifiez votre boîte mail",
        data.message,
        [
          {
            text: "Continuer",
            onPress: () =>
              router.push({
                pathname: "/resetPassword",
                params: { email: normalizedEmail },
              }),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error.message || "Impossible d'envoyer le code."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity
          onPress={() => router.back()}
          style={styles.backButton}
        >
          <Text style={styles.backText}>‹ Retour</Text>
        </TouchableOpacity>

        <Image source={logo} style={{height: 100, width: 100, alignSelf: "center", borderRadius: 18}}/>

        <Text style={styles.title}>Mot de passe oublié ?</Text>

        <Text style={styles.subtitle}>
          Pas de souci ! Saisissez votre adresse e-mail.
          Nous vous enverrons un code à 6 chiffres pour
          réinitialiser votre mot de passe.
        </Text>

        <Text style={styles.label}>Adresse e-mail</Text>

        <TextInput
          style={styles.input}
          placeholder="exemple@email.com"
          placeholderTextColor="#9CA3AF"
          keyboardType="email-address"
          autoCapitalize="none"
          autoCorrect={false}
          value={email}
          onChangeText={setEmail}
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.disabled]}
          onPress={handleSendCode}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              Envoyer le code
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() => router.replace("/login")}
          style={styles.loginLink}
        >
          <Text style={styles.loginText}>
            Retour à la connexion
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
    paddingTop: 20
  },
  content: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: 25,
    paddingVertical: 35,
  },
  backButton: {
    position: "absolute",
    top: 45,
    left: 25,
  },
  backText: {
    color: "#0D9488",
    fontSize: 16,
    fontFamily: "Montt",
  },
  logo: {
    width: 70,
    height: 70,
    borderRadius: 22,
    backgroundColor: "#0D9488",
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: 25,
  },
  logoText: {
    fontSize: 42,
    color: "#FFFFFF",
    fontWeight: "bold",
  },
  title: {
    fontSize: 27,
    fontFamily: "Montt",
    color: "#172B3A",
    textAlign: "center",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 23,
    marginBottom: 35,
    fontFamily: "Montmed"
  },
  label: {
    fontSize: 14,
    fontFamily: "Montt",
    color: "#334155",
    marginBottom: 9,
  },
  input: {
    height: 55,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    fontSize: 15,
    marginBottom: 22,
    color: "#172B3A",
    fontFamily: "Mont"
  },
  button: {
    height: 55,
    borderRadius: 14,
    backgroundColor: "#0D9488",
    justifyContent: "center",
    alignItems: "center",
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontFamily: "Montt"
  },
  loginLink: {
    marginTop: 25,
    alignItems: "center",
  },
  loginText: {
    color: "#0D9488",
    fontFamily: "Montt",
    fontSize: 15,
  },
});