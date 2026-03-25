import React, { useState, useEffect } from 'react'; // Added useEffect
import { StyleSheet, Text, TextInput, TouchableOpacity, View, SafeAreaView, ScrollView, Alert } from 'react-native';
import axios from 'axios';
import AsyncStorage from '@react-native-async-storage/async-storage'; // Added this

export default function App() {
  const [text, setText] = useState('');
  const [translation, setTranslation] = useState('Your translation and grammar tips will appear here...');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<{id: string, text: string, result: string}[]>([]);

  // 1. Load history from the phone's memory when the app first opens
  useEffect(() => {
    const loadHistory = async () => {
      try {
        const savedData = await AsyncStorage.getItem('translation_history');
        if (savedData) {
          setHistory(JSON.parse(savedData));
        }
      } catch (error) {
        console.log("Error loading history:", error);
      }
    };
    loadHistory();
  }, []);

  // 2. Save history to the phone's memory whenever the 'history' list changes
  useEffect(() => {
    const saveHistory = async () => {
      try {
        await AsyncStorage.setItem('translation_history', JSON.stringify(history));
      } catch (error) {
        console.log("Error saving history:", error);
      }
    };
    saveHistory();
  }, [history]);

  const handleTranslate = async () => {
  if (!text) {
    Alert.alert("Empty Input", "Please type something in English!");
    return;
  }

  setLoading(true);
  setTranslation("Consulting the AI teacher...");

  try {
    const response = await axios.post(
      'https://api.openai.com/v1/chat/completions',
      {
        model: "gpt-4o-mini",
        messages: [
          { 
            role: "system", 
            content: "You are an expert Spanish tutor. Translate the user's English text into Spanish. Then, provide a short 'Grammar Insight' explaining a rule used (like verb conjugation, gender, or formal vs informal tone)." 
          },
          { role: "user", content: text }
        ],
        temperature: 0.7,
      },
      {
        headers: {
          'Authorization': `Bearer ${process.env.EXPO_PUBLIC_OPENAI_API_KEY}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const aiResult = response.data.choices[0].message.content;
    setTranslation(aiResult);

    // Save this to our history list
    const newHistoryItem = { id: Date.now().toString(), text: text, result: aiResult };
    setHistory(prev => [newHistoryItem, ...prev].slice(0, 5));

  } catch (error: any) {
    console.error(error);
    const errorMsg = error.response?.data?.error?.message || "Check your connection.";
    Alert.alert("Translation Error", errorMsg);
    setTranslation("Ready for another try?");
  } finally {
    setLoading(false);
  }
};

 return (
    <SafeAreaView style={styles.container}>
      {/* ScrollView allows the user to swipe up when the history list gets long */}
      <ScrollView contentContainerStyle={{ alignItems: 'center', paddingBottom: 40 }}>
        <Text style={styles.title}>Contexto Spanish</Text>
        <Text style={styles.subtitle}>Learn the 'Why' behind the words</Text>
        
        <TextInput
          style={styles.input}
          placeholder="e.g., I am going to the park..."
          placeholderTextColor="#999"
          onChangeText={setText}
          value={text}
          multiline
        />

        <TouchableOpacity 
          style={[styles.button, loading && { backgroundColor: '#ccc' }]} 
          onPress={handleTranslate}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? "Thinking..." : "Translate & Explain"}</Text>
        </TouchableOpacity>

        <View style={styles.resultCard}>
          <Text style={styles.resultText}>{translation}</Text>
        </View>

        {/* --- STEP 3: HISTORY SECTION START --- */}
        {history.length > 0 && (
          <View style={styles.historySection}>
            <Text style={styles.historyTitle}>Recent Translations</Text>
            {history.map((item) => (
              <View key={item.id} style={styles.historyCard}>
                <Text style={styles.historyOriginal}>{item.text}</Text>
                {/* We use numberOfLines to keep the history preview neat */}
                <Text style={styles.historyResult} numberOfLines={3}>
                  {item.result}
                </Text>
              </View>
            ))}
            
            {/* Optional: Clear History Button */}
            <TouchableOpacity onPress={() => setHistory([])} style={{ marginTop: 10 }}>
              <Text style={{ color: '#ff3b30', textAlign: 'center' }}>Clear History</Text>
            </TouchableOpacity>
          </View>
        )}
        {/* --- STEP 3: HISTORY SECTION END --- */}
        
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#121212' 
  },
  title: { 
    fontSize: 32, 
    fontWeight: '800', 
    marginTop: 40, 
    color: '#f2f2f7' 
  },
  subtitle: { 
    fontSize: 16, 
    color: '#fafaff', 
    marginBottom: 20 
  },
  input: { 
    width: '90%', 
    height: 120, 
    backgroundColor: '#575151', 
    borderRadius: 15, 
    padding: 20, 
    fontSize: 18, 
    borderWidth: 1, 
    borderColor: '#d1d1d6', 
    textAlignVertical: 'top', 
    color: '#ffffff'
  },
  button: { 
    backgroundColor: '#007aff', 
    paddingVertical: 18, 
    borderRadius: 15, 
    width: '90%', 
    marginTop: 20, 
    alignItems: 'center' 
  },
  buttonText: { 
    color: '#ffffff', 
    fontWeight: 'bold', 
    fontSize: 18 
  },
  resultCard: { 
    width: '90%', 
    backgroundColor: '#575151', 
    borderRadius: 15, 
    padding: 20, 
    marginTop: 25, 
    minHeight: 150, 
    shadowColor: '#000', 
    shadowOpacity: 0.05, 
    shadowRadius: 10 
  },
  resultText: { 
    fontSize: 18, 
    color: '#ffffff', 
    lineHeight: 26 
  },

  // --- ADD THESE NEW STYLES HERE ---
  historySection: { 
    width: '90%', 
    marginTop: 40 
  },
  historyTitle: { 
    fontSize: 22, 
    fontWeight: 'bold', 
    color: '#ffffff', 
    marginBottom: 15 
  },
  historyCard: { 
    backgroundColor: '#575151', 
    padding: 15, 
    borderRadius: 12, 
    marginBottom: 10, 
    borderWidth: 1, 
    borderColor: '#e5e5ea' 
  },
  historyOriginal: { 
    fontWeight: 'bold', 
    color: '#97bee8', 
    marginBottom: 5 
  },
  historyResult: { 
    color: '#fcfcff', 
    fontSize: 14 
  },
});