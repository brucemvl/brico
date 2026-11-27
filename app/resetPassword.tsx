import { useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";

const API_URL = "https://brico-8fih.onrender.com/api";

export default function ResetPassword() {
  const router = useRouter();
  const { email } = useLocalSearchParams<{ email: string }>();

  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const handleResetPassword = async () => {
    if (!email) {
      Alert.alert("Erreur", "Adresse e-mail manquante.");
      return;
    }

    if (!/^\d{6}$/.test(code)) {
      Alert.alert(
        "Code invalide",
        "Veuillez saisir les 6 chiffres reçus par e-mail."
      );
      return;
    }

    if (newPassword.length < 8) {
      Alert.alert(
        "Mot de passe trop court",
        "Votre mot de passe doit contenir au moins 8 caractères."
      );
      return;
    }

    if (newPassword !== confirmPassword) {
      Alert.alert(
        "Erreur",
        "Les deux mots de passe ne correspondent pas."
      );
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(
        `${API_URL}/auth/reset-password`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            email,
            code,
            newPassword,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || "Réinitialisation impossible.");
      }

      Alert.alert(
        "Mot de passe modifié",
        "Votre nouveau mot de passe a bien été enregistré.",
        [
          {
            text: "Se connecter",
            onPress: () => router.replace("/login"),
          },
        ]
      );
    } catch (error: any) {
      Alert.alert(
        "Erreur",
        error.message || "Une erreur est survenue."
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

        <View style={styles.logo}>
          <Text style={styles.logoText}>B</Text>
        </View>

        <Text style={styles.title}>Nouveau mot de passe</Text>

        <Text style={styles.subtitle}>
          Saisissez le code envoyé à :
          {"\n"}
          <Text style={styles.email}>{email}</Text>
        </Text>

        <Text style={styles.label}>Code de vérification</Text>

        <TextInput
          style={styles.input}
          placeholder="123456"
          placeholderTextColor="#9CA3AF"
          keyboardType="number-pad"
          maxLength={6}
          value={code}
          onChangeText={(value) =>
            setCode(value.replace(/\D/g, "").slice(0, 6))
          }
        />

        <Text style={styles.label}>Nouveau mot de passe</Text>

        <TextInput
          style={styles.input}
          placeholder="8 caractères minimum"
          placeholderTextColor="#9CA3AF"
          secureTextEntry
          autoCapitalize="none"
          value={newPassword}
          onChangeText={setNewPassword}
        />

        <Text style={styles.label}>Confirmer le mot de passe</Text>

        <TextInput
          style={styles.input}
          placeholder="Confirmez votre mot de passe"
          placeholderTextColor="#9CA3AF"
          secureTextEntry
          autoCapitalize="none"
          value={confirmPassword}
          onChangeText={setConfirmPassword}
        />

        <TouchableOpacity
          style={[styles.button, loading && styles.disabled]}
          onPress={handleResetPassword}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>
              Modifier mon mot de passe
            </Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          onPress={() =>
            router.replace({
              pathname: "/forgotPassword",
            })
          }
          style={styles.resendLink}
        >
          <Text style={styles.resendText}>
            Demander un nouveau code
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
    fontWeight: "600",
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
    fontSize: 26,
    fontWeight: "bold",
    color: "#172B3A",
    textAlign: "center",
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 15,
    color: "#64748B",
    textAlign: "center",
    lineHeight: 23,
    marginBottom: 30,
  },
  email: {
    color: "#0D9488",
    fontWeight: "bold",
  },
  label: {
    fontSize: 14,
    fontWeight: "600",
    color: "#334155",
    marginBottom: 8,
  },
  input: {
    height: 54,
    borderWidth: 1,
    borderColor: "#E2E8F0",
    borderRadius: 14,
    backgroundColor: "#FFFFFF",
    paddingHorizontal: 16,
    fontSize: 15,
    marginBottom: 19,
    color: "#172B3A",
  },
  button: {
    height: 55,
    borderRadius: 14,
    backgroundColor: "#0D9488",
    justifyContent: "center",
    alignItems: "center",
    marginTop: 5,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  resendLink: {
    marginTop: 23,
    alignItems: "center",
  },
  resendText: {
    color: "#0D9488",
    fontWeight: "600",
  },
});