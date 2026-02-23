import { FlatList, View, Text, Alert, Image } from "react-native";
import { useEffect, useState } from "react";
import { Appbar, Button, Card, Dialog, Portal, TextInput } from "react-native-paper";  
import { SafeAreaView } from "react-native-safe-area-context";
import * as SQLite from "expo-sqlite";
import * as ImagePicker from 'expo-image-picker';


type Book = {
  id: number;
  title: string;
  author: string;
  genre: string;
  year: number;
  description: string;
  publisher: string;
  image: string;
};

const db = SQLite.openDatabaseSync("books.db", {
  useNewConnection: true,

});


export default function BooksPage() {
  const [books, setBooks] = useState<Book[]>([
    {
      id: 1,
      title: "As Long As The Lemon Trees Grows",
      author: "Zoulfa Katouh",
      genre: "Fiction",
      year: 2022,
      description: "A gripping tale of racial injustice and childhood innocence.",
      publisher: "J.B. Lippincott & Co.",
      image: "https://i.gr-assets.com/images/S/compressed.photo.goodreads.com/books/1642433141l/57390604.jpg"
    },
    {
      id: 2,
      title: "1984",
      author: "George Orwell",
      genre: "Dystopian Fiction",
      year: 1948,
      description: "A dystopian social science fiction novel about totalitarian control.",
      publisher: "Secker & Warburg",
      image: "https://example.com/1984.jpg"
    }
  ]);

  const [editId, setEditId] = useState<number | null>(null);
  const [visible, setVisible] = useState(false);
  const [formData, setFormData] = useState({
    title: "",  
    author: "",
    genre: "",
    year: "",
    description: "",
    publisher: "",
    image: "",
  });

  async function pickImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [3, 4],
        quality: 0.9,
      });

      if (!result.canceled) {
        setFormData({ ...formData, image: result.assets[0].uri });
      }
    } catch (error) {
      Alert.alert("Gagal memilih gambar:");
    }
  }

  async function initDatabase() {
    try {
      await db.execAsync(
        `CREATE TABLE IF NOT EXISTS books (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          title TEXT NOT NULL,
          author TEXT NOT NULL,
          genre TEXT NOT NULL,
          year INTEGER NOT NULL,
          description TEXT,
          publisher TEXT,
          imageUrl TEXT
        );`
      );
    }
    catch (error) {
      console.error("Error initializing database:", error);
    }
  }

  useEffect(() => {
      initDatabase();
    }, []);

  async function loadBooks(){
    try {
      const result = await db.getAllAsync(
        `SELECT * FROM books ORDER BY id DESC;`
      )
    } catch (error) {
      Alert.alert("Gagal memuat data buku dari database.");
    }
  }

  useEffect(() => {
      loadBooks();
    }
  )
  async function addBooks() {
    try {
      const year = parseInt(formData.year);

      if (editId){
        await db.runAsync(
          `UPDATE books set title = ?, author = ?, genre = ?, year = ?, description = ?, publisher = ?, image = ? WHERE id = ?;`,
          [
            formData.title,
            formData.author,
            formData.genre,
            year,
            formData.description,
            formData.publisher,
            formData.image,
            editId
          ],
        )
        const updatedBooks = books.map((book) => {
          if (book.id === editId) {
            return {
              ...book,
              title: formData.title,
              author: formData.author,
              genre: formData.genre,
              year: year,
              description: formData.description,
              publisher: formData.publisher,
              image: formData.image
            };
          }
          return book;
        }
        );
        setBooks(updatedBooks);
        setEditId(null);
      } else {
        await db.runAsync(
        `INSERT INTO books (title, author, genre, year, description, publisher, imageUrl) 
        VALUES (?, ?, ?, ?, ?, ?, ?);`, 
        [
          formData.title, 
          formData.author, 
          formData.genre, 
          year, 
          formData.description, 
          formData.publisher, 
          formData.image
        ]
      );

      const newBooks = {
        id: Date.now(),
        title: formData.title,
        author: formData.author,
        genre: formData.genre,
        year: year,
        description: formData.description,
        publisher: formData.publisher,
        image: formData.image
      };
      
      setBooks([...books, newBooks]);
      }
    } catch (error) {
      console.error("Error adding book:", error);
    }
  }

  async function deleteBooks(id: any) {
    try {
      await db.runAsync(`DELETE FROM books WHERE id = ?;`,[id]);
      setBooks(books.filter((book) => book.id !== id));
    } catch (error) {
      console.error("Error deleting book:", error);
    }
  }

  async function handleEdit(book: Book) {
    setFormData({
      title: book.title,
      author: book.author,
      genre: book.genre,
      year: book.year.toString(),
      description: book.description,
      publisher: book.publisher,
      image: book.image
    });
    setEditId(book.id);
    setVisible(true);
  }

  return (
    <View>

      <Appbar.Header>
        <Appbar.BackAction onPress={() => {}} />
        <Appbar.Content title="Books Page" />
      </Appbar.Header>

      <View style={{ padding: 8 }}>
        <FlatList
          data={books}
          keyExtractor={(item) => item.id.toString()}
          numColumns={2}
          columnWrapperStyle={{ justifyContent: "space-between" , gap: 12}}
          renderItem={({ item }) => (
            <Card
              style={{
              width: "48%",
              padding: 8,
              marginBottom: 12,
              boxShadow: "0 4px 6px rgba(0, 0, 0, 0.1)",
              borderRadius: 12,
              }}
            >

              <Card.Cover source={{ uri: item.image }} style={{ borderRadius: 8 }} />
              <View style={{ padding: 8, justifyContent: "center" }}>
                <Text style={{ fontSize: 20, fontWeight: "bold", marginBottom: 4 }}>
                  {item.title}
                </Text>

                <Text style={{ fontSize: 16, color: "gray" }}>
                  {item.author} - {item.year} - {item.genre}
                </Text>

                <Text style={{ fontSize: 11, marginTop: 6, color: "gray"}}>
                  {item.description} - {item.publisher}
                </Text>
              </View>
              
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10,  }}>
                <Button
                  mode="contained"
                  onPress={() => {
                    handleEdit(item);
                  }}
                  buttonColor="gray"
                  style={{ flex: 1 }}
                >
                  EDIT
                </Button>

                <Button
                  mode="contained"
                  onPress={() => 
                    deleteBooks(item.id)
                  }
                  buttonColor="#FF3B30"
                  style={{ flex: 1 }}
                >
                  DELETE
                </Button>
              </View>
            </Card>
          )}
        />
      </View>
      
      <Portal>
      <Dialog visible={visible} onDismiss={() => setVisible(false)}>
        <Dialog.Title>This is a title</Dialog.Title>
        <Dialog.Content>
          <View style={{marginBottom: 10}}>
            <View>
              {formData.image ? (
                <View style={{ 
                    marginBottom: 8,
                    width: 120,
                    height: 160,
                    backgroundColor: "#f0f0f0",
                    borderRadius: 8,
                    overflow: "hidden",
                    
                  }}>
                  <Image
                    source={{ uri: formData.image }}
                    style={{ width: "100%", height: "100%" }}
                    resizeMode="cover"
                  />
                </View>
              ):(
                <View style={{
                    marginBottom: 8,
                    width: 120,
                    height: 160,
                    backgroundColor: "#f0f0f0",
                    borderRadius: 8,
                    overflow: "hidden",
                    justifyContent: "center",
                    alignItems: "center",
                }}>
                  <Text style={{ textAlign: "center"}}>Lah Gambarnya Ga Ada Tuh</Text>
                </View>
              )}
            </View>
            
            <Button mode="outlined" onPress={pickImage}>
              Pilih Gambar
            </Button>

            <TextInput 
              label={"judul"} 
              mode={"outlined"} 
              onChangeText={(text) => {
                  setFormData({ ...formData, title:text})
              }}
              value={formData.title}
              style={{marginBottom: 12}}
              />

            <TextInput 
              label={"Penulis"} 
              mode={"outlined"} 
              onChangeText={(text) => {
                  setFormData({ ...formData, author:text})
              }}
              value={formData.author}
              style={{marginBottom: 12}}
              />

            <TextInput 
              label={"Kategori"} 
              mode={"outlined"} 
              onChangeText={(text) => {
                  setFormData({ ...formData, genre:text})
              }}
              value={formData.genre}
              style={{marginBottom: 12}}
              />
            <TextInput 
              label={"Tahun"} 
              mode={"outlined"} 
              onChangeText={(text) => {
                  setFormData({ ...formData, year:text})
              }}
              value={formData.year}
              keyboardType="number-pad" 
              style={{marginBottom: 12}}
              />

            <TextInput 
              label={"Deskripsi"} 
              mode={"outlined"} 
              multiline 
              onChangeText={(text) => {
                  setFormData({ ...formData, description:text})
              }}
              value={formData.description}
              numberOfLines={3} 
              style={{marginBottom: 12}}
              />
        </View>
        </Dialog.Content>

        <Dialog.Actions>
          <Button onPress={() => setVisible(false)}>Cancel</Button>
          <Button onPress={() => {
            setVisible(false);
            addBooks();
          }}>Save</Button>

        </Dialog.Actions>
      </Dialog>
    </Portal>
    </View>
  );
}