import * as ImagePicker from "expo-image-picker";
import * as SQLite from "expo-sqlite";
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
  qty: number;
  checked: number;
  icon: string | null;
};

const db = SQLite.openDatabaseSync("belanja.db");

export default function MyBelanja() {
  const [belanja, setBelanja] = useState<Belanja[]>([]);
  const [visible, setVisible] = useState(false);
  const [editId, setEditId] = useState<number | null>(null);
  const [confirmVisible, setConfirmVisible] = useState(false);

  const [form, setForm] = useState({
    name: "",
    price: "",
    qty: "1",
    icon: "",
  });

  // load data
  useEffect(() => {
    init();
  }, []);

  async function init() {
    await db.execAsync(`
      CREATE TABLE IF NOT EXISTS belanja (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        price INTEGER NOT NULL,
        qty INTEGER NOT NULL,
        checked INTEGER DEFAULT 0,
        icon TEXT
      );
    `);

    loadData();
  }

  async function loadData() {
    const result = await db.getAllAsync<Belanja>(
      `SELECT * FROM belanja ORDER BY id DESC;`,
    );
    setBelanja(result);
  }

  // Pilih gambar dari galeri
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

  function removeImage() {
    setForm({ ...form, icon: "" });
    setConfirmVisible(false);
  }

  // save belanjaan / update belanjaan
  async function saveBelanja() {
    if (!form.name || !form.price) {
      Alert.alert("Isi nama & harga dulu.");
      return;
    }

    const price = parseInt(form.price);
    const qty = parseInt(form.qty);
    const iconValue = form.icon ? form.icon : null;

    if (editId) {
      await db.runAsync(
        `UPDATE belanja 
          SET name=?, price=?, qty=?, icon=? 
          WHERE id=?;`,
        [form.name, price, qty, iconValue, editId],
      );
    } else {
      await db.runAsync(
        `INSERT INTO belanja (name, price, qty, icon)
          VALUES (?, ?, ?, ?);`,
        [form.name, price, qty, iconValue],
      );
    }

    resetForm();
    loadData();
  }

  function resetForm() {
    setForm({ name: "", price: "", qty: "1", icon: "" });
    setEditId(null);
    setVisible(false);
  }

  // Delete apus belanjaan
  async function deleteBelanja(id: number) {
    await db.runAsync(`DELETE FROM belanja WHERE id=?;`, [id]);
    loadData();
  }

  // check / uncheck belanjaan
  async function toggleCheck(item: Belanja) {
    const newValue = item.checked ? 0 : 1;

    await db.runAsync(`UPDATE belanja SET checked=? WHERE id=?;`, [
      newValue,
      item.id,
    ]);

    loadData();
  }

  // TOTAL hanya yg belum dicheck 
  const total = belanja
    .filter((b) => b.checked === 0)
    .reduce((sum, b) => sum + b.price * b.qty, 0);

  return (
    <View style={{ flex: 1, backgroundColor: "#F4F6FF" }}>
      <Appbar.Header style={{ backgroundColor: "#4E73FF" }}>
        <Appbar.Content title="MyBelanja" />
        <Appbar.Action icon="plus" onPress={() => setVisible(true)} />
      </Appbar.Header>

      <FlatList
        data={belanja}
        keyExtractor={(item) => item.id.toString()}
        contentContainerStyle={{ padding: 16 }}
        renderItem={({ item }) => (
          <Card
            style={{
              marginBottom: 16,
              borderRadius: 20,
              backgroundColor: "#FFFFFF",
              elevation: 4,
            }}
          >
            <Card.Content>
              <View style={{ flexDirection: "row", alignItems: "center" }}>
                {item.icon ? (
                  <Image
                    source={{ uri: item.icon }}
                    style={{
                      width: 60,
                      height: 60,
                      borderRadius: 14,
                      marginRight: 12,
                    }}
                  />
                ) : null}

                <Checkbox
                  status={item.checked ? "checked" : "unchecked"}
                  onPress={() => toggleCheck(item)}
                  color="#4E73FF"
                />

                <View style={{ flex: 1 }}>
                  <Text
                    style={{
                      fontSize: 18,
                      fontWeight: "bold",
                      color: "#333",
                      textDecorationLine: item.checked
                        ? "line-through"
                        : "none",
                    }}
                  >
                    {item.name}
                  </Text>
                  <Text style={{ color: "#666" }}>
                    Rp {item.price.toLocaleString()} × {item.qty}
                  </Text>
                </View>
              </View>

              <View style={{ flexDirection: "row", gap: 8, marginTop: 12 }}>
                <Button
                  mode="outlined"
                  onPress={() => {
                    setForm({
                      name: item.name,
                      price: item.price.toString(),
                      qty: item.qty.toString(),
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
                  buttonColor="#FF5C5C"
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
          backgroundColor: "#4E73FF",
        }}
      >
        <Text style={{ color: "white", fontSize: 20, fontWeight: "bold" }}>
          Total: Rp {total.toLocaleString()}
        </Text>
      </View>

      // Dialog edit / tambah belanjaan
      <Portal>
        <Dialog visible={visible} onDismiss={resetForm}>
          <Dialog.Title>
            {editId ? "Edit Belanja" : "Tambah Belanja"}
          </Dialog.Title>

          <Dialog.Content>
            <Button
              mode="outlined"
              onPress={pickImage}
              style={{ marginBottom: 12 }}
            >
              Pilih Gambar
            </Button>

            {form.icon ? (
              <>
                <Image
                  source={{ uri: form.icon }}
                  style={{
                    width: 90,
                    height: 90,
                    borderRadius: 14,
                    alignSelf: "center",
                    marginBottom: 10,
                  }}
                />

                <Button
                  mode="text"
                  textColor="#FF5C5C"
                  onPress={() => setConfirmVisible(true)}
                >
                  Hapus Gambar
                </Button>
              </>
            ) : null}

            <TextInput
              label="Nama Barang"
              value={form.name}
              onChangeText={(text) => setForm({ ...form, name: text })}
              style={{ marginBottom: 12 }}
            />

            <TextInput
              label="Harga"
              keyboardType="number-pad"
              value={form.price}
              onChangeText={(text) => setForm({ ...form, price: text })}
              style={{ marginBottom: 12 }}
            />

            <TextInput
              label="Jumlah"
              keyboardType="number-pad"
              value={form.qty}
              onChangeText={(text) => setForm({ ...form, qty: text })}
            />
          </Dialog.Content>

          <Dialog.Actions>
            <Button onPress={resetForm}>Batal</Button>
            <Button onPress={saveBelanja}>Simpan</Button>
          </Dialog.Actions>
        </Dialog>

        // Validasi hapus gambar
        <Dialog
          visible={confirmVisible}
          onDismiss={() => setConfirmVisible(false)}
        >
          <Dialog.Title>Hapus Gambar?</Dialog.Title>
          <Dialog.Content>
            <Text style={{ color: "white" }}>Yakin mau hapus gambar ini?</Text>
          </Dialog.Content>
          <Dialog.Actions>  
            <Button onPress={() => setConfirmVisible(false)}>Batal</Button>
            <Button onPress={removeImage} textColor="#FF5C5C">
              Hapus
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  );
}
