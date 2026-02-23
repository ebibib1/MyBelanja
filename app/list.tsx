import * as SQLite from "expo-sqlite";
import * as ImagePicker from "expo-image-picker";
import { useEffect, useState } from "react";
import { Alert, FlatList, Image, Text, View } from "react-native";
import {
  Appbar,
  Button,
  Card,
  Checkbox,
  Dialog,
  Portal,
  TextInput,
} from "react-native-paper";

type Belanja = {
  id: number;
  name: string;
  price: number;
  quantity: number;
  checked: number;
  icon: string | null;
};

const db = SQLite.openDatabaseSync("belanja.db");

export default function MyBelanja() {
  const [belanja, setBelanja] = useState<Belanja[]>([]);
  const [visible, setVisible] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);

  const [form, setForm] = useState({
    name: "",
    price: "",
    quantity: "1",
    icon: "",
  });

  // ================= INIT DB =================
  useEffect(() => {
    init();
  }, []);

    async function init() {
    await db.execAsync(`DROP TABLE IF EXISTS belanja;`);

    await db.execAsync(`
      CREATE TABLE belanja (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        quantity INTEGER NOT NULL,
        checked INTEGER DEFAULT 0,
        icon TEXT
      );
    `);

    loadData();
  }

  async function loadData() {
    const result = await db.getAllAsync<Belanja>(
      `SELECT * FROM belanja ORDER BY id DESC;`
    );
    setBelanja(result);
  }

  // ================= IMAGE PICKER =================
  async function pickImage() {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled) {
      setForm({ ...form, icon: result.assets[0].uri });
    }
  }

  // ================= SAVE =================
  async function saveBelanja() {
    if (!form.name || !form.price) {
      Alert.alert("Isi nama & harga dulu.");
      return;
    }

    const price = parseInt(form.price);
    const quantity = parseInt(form.quantity);

    if (editId) {
      await db.runAsync(
        `UPDATE belanja 
          SET name=?, price=?, quantity=?, icon=? 
          WHERE id=?;`,
        [form.name, price, quantity, form.icon, editId]
      );
    } else {
      await db.runAsync(
        `INSERT INTO belanja (name, price, quantity, icon)
          VALUES (?, ?, ?, ?);`,
        [form.name, price, quantity, form.icon]
      );
    }

    resetForm();
    loadData();
  }

  function resetForm() {
    setForm({ name: "", price: "", quantity: "1", icon: "" });
    setEditId(null);
    setVisible(false);
  }

  // ================= DELETE =================
  async function deleteBelanja(id: number) {
    await db.runAsync(`DELETE FROM belanja WHERE id=?;`, [id]);
    loadData();
  }

  // ================= CHECK =================
  async function toggleCheck(item: Belanja) {
    const newValue = item.checked ? 0 : 1;

    await db.runAsync(
      `UPDATE belanja SET checked=? WHERE id=?;`,
      [newValue, item.id]
    );

    loadData();
  }

  const total = belanja
    .filter((b) => b.checked === 0)
    .reduce((sum, b) => sum + b.price * b.quantity, 0);

  // ================= UI =================
  return (
    <View style={{ flex: 1, backgroundColor: "#f6f7fb" }}>
      <Appbar.Header style={{ backgroundColor: "#6C63FF" }}>
        <Appbar.Content title="MyList" />
        <Appbar.Action icon="plus" onPress={() => setVisible(true)} />
      </Appbar.Header>

      <FlatList
        data={belanja}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <Card style={{ marginBottom: 16, borderRadius: 16 }}>
            <Card.Content>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {item.icon ? (
                  <Image
                    source={{ uri: item.icon }}
                    style={{
                      width: 50,
                      height: 50,
                      borderRadius: 12,
                      marginRight: 12,
                    }}
                  />
                ) : null}

                <Checkbox
                  status={item.checked ? "checked" : "unchecked"}
                  onPress={() => toggleCheck(item)}
                />

                <View style={{ flex: 1 }}>
                  <Text style={{ fontSize: 18, fontWeight: "bold" }}>
                    {item.name}
                  </Text>
                  <Text style={{ color: "#666" }}>
                    Rp {item.price.toLocaleString()} × {item.quantity}
                  </Text>
                </View>
              </View>

              <View
                style={{
                  flexDirection: "row",
                  gap: 8,
                  marginTop: 12,
                }}
              >
                <Button
                  mode="outlined"
                  onPress={() => {
                    setForm({
                      name: item.name,
                      price: item.price.toString(),
                      quantity: item.quantity.toString(),
                      icon: item.icon ?? "",
                    });
                    setEditId(item.id);
                    setVisible(true);
                  }}
                >
                  Edit
                </Button>

                <Button
                  mode="contained"
                  buttonColor="#FF4D4F"
                  onPress={() => deleteBelanja(item.id)}
                >
                  Hapus
                </Button>
              </View>
            </Card.Content>
          </Card>
        )}
      />

      <View
        style={{
          padding: 20,
          backgroundColor: "#6C63FF",
        }}
      >
        <Text style={{ color: "white", fontSize: 18, fontWeight: "bold" }}>
          Total: Rp {total.toLocaleString()}
        </Text>
      </View>

      <Portal>
        <Dialog visible={visible} onDismiss={resetForm}>
          <Dialog.Title>Tambah Belanja</Dialog.Title>
          <Dialog.Content>
            <Button
              mode="outlined"
              onPress={pickImage}
              style={{ marginBottom: 12 }}
            >
              Pilih Gambar
            </Button>

            <TextInput
              label="Nama Barang"
              value={form.name}
              onChangeText={(text) =>
                setForm({ ...form, name: text })
              }
              style={{ marginBottom: 12 }}
            />

            <TextInput
              label="Harga"
              keyboardType="number-pad"
              value={form.price}
              onChangeText={(text) =>
                setForm({ ...form, price: text })
              }
              style={{ marginBottom: 12 }}
            />

            <TextInput
              label="Jumlah"
              keyboardType="number-pad"
              value={form.quantity}
              onChangeText={(text) =>
                setForm({ ...form, quantity: text })
              }
            />
          </Dialog.Content>

          <Dialog.Actions>
            <Button onPress={resetForm}>Batal</Button>
            <Button onPress={saveBelanja}>Simpan</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}