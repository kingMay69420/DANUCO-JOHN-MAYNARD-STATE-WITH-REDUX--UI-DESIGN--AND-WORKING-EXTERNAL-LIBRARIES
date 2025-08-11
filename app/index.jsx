import { configureStore, createSlice, nanoid } from "@reduxjs/toolkit";
import { useMemo, useState } from "react";
import { FlatList, KeyboardAvoidingView, Platform, SafeAreaView, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Appbar, Avatar, Banner, Button, Card, Divider, MD3DarkTheme, MD3LightTheme, Provider as PaperProvider, Switch, Text, TextInput } from "react-native-paper";
import { Provider as ReduxProvider, useDispatch, useSelector } from "react-redux";

/********************
 * Managing State with Redux
 ********************/

// UI slice: theme + banners
const uiSlice = createSlice({
  name: "ui",
  initialState: { darkMode: false, showBanner: true, showTodoBanner: false },
  reducers: {
    toggleDarkMode(state) {
      state.darkMode = !state.darkMode;
    },
    dismissBanner(state) {
      state.showBanner = false;
    },
    showTodoBanner(state) {
      state.showTodoBanner = true;
    },
    hideTodoBanner(state) {
      state.showTodoBanner = false;
    },
  },
});

// Todo slice, now all todos in state.items, use 'done' boolean for status
const todosSlice = createSlice({
  name: "todos",
  initialState: { items: [] },
  reducers: {
    addTodo: {
      reducer(state, action) {
        state.items.unshift(action.payload);
      },
      prepare(title) {
        return { payload: { id: nanoid(), title, done: false, createdAt: Date.now() } };
      },
    },
    toggleTodo(state, action) {
      const t = state.items.find((x) => x.id === action.payload);
      if (t) t.done = !t.done;
    },
    removeTodo(state, action) {
      state.items = state.items.filter((x) => x.id !== action.payload);
    },
    clearTodos(state) {
      state.items = [];
    },
    clearDoneTodos(state) {
      state.items = state.items.filter((x) => !x.done);
    },
  },
});

const { toggleDarkMode, dismissBanner, showTodoBanner, hideTodoBanner } = uiSlice.actions;
const { addTodo, toggleTodo, removeTodo, clearTodos, clearDoneTodos } = todosSlice.actions;

const store = configureStore({
  reducer: {
    ui: uiSlice.reducer,
    todos: todosSlice.reducer,
  },
});

/********************
 * App Root
 ********************/

export default function App() {
  return (
    <ReduxProvider store={store}>
      <ThemedApp />
    </ReduxProvider>
  );
}

function ThemedApp() {
  const darkMode = useSelector((s) => s.ui.darkMode);
  const theme = useMemo(() => (darkMode ? MD3DarkTheme : MD3LightTheme), [darkMode]);
  // Set a more professional background color for both themes
  theme.colors.background = darkMode ? "#181a20" : "#f8f9fb";
  return (
    <PaperProvider theme={theme}>
      <SafeAreaView style={{ flex: 1, backgroundColor: theme.colors.background }}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === "ios" ? "padding" : undefined}>
          <AppScaffold />
        </KeyboardAvoidingView>
      </SafeAreaView>
    </PaperProvider>
  );
}

function AppScaffold() {
  const dispatch = useDispatch();
  const { width } = useWindowDimensions();
  const isTablet = width >= 800;
  const showBanner = useSelector((s) => s.ui.showBanner);
  const showTodoBanner = useSelector((s) => s.ui.showTodoBanner);

  return (
    <View style={[styles.container, isTablet && styles.containerTablet]}>
      <Appbar.Header style={styles.header}>
        <Appbar.Content title="Todo Pro" subtitle={`on ${Platform.OS}`} titleStyle={styles.headerTitle} />
        <DarkModeSwitch />
      </Appbar.Header>

      {showBanner && (
        <Banner
          visible
          actions={[{ label: "Got it", onPress: () => dispatch(dismissBanner()) }]}
          icon={({ size }) => (
            <Avatar.Icon size={size} icon="information-outline" />
          )}
          style={styles.banner}
        >
          Welcome! This app demonstrates a professional, responsive Todo list with Redux and React Native Paper.
        </Banner>
      )}

      {showTodoBanner && (
        <Banner
          visible
          actions={[{ label: "Dismiss", onPress: () => dispatch(hideTodoBanner()) }]}
          icon={({ size }) => (
            <Avatar.Icon size={size} icon="plus-circle-outline" />
          )}
          style={styles.bannerSuccess}
        >
          New todo added!
        </Banner>
      )}

      <ScrollView
        style={styles.content}
        contentContainerStyle={[
          isTablet ? styles.contentTablet : null,
          { paddingBottom: 24, flexGrow: 1, justifyContent: "flex-start" },
        ]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={[styles.column, isTablet && styles.columnTablet]}>
          <TodosCard />
          <DoneTodosCard />
        </View>
      </ScrollView>

      <Appbar style={styles.footer}>
        <Appbar.Action icon="github" accessibilityLabel="GitHub" onPress={() => {}} />
        <Appbar.Content title="Todo Pro" subtitle={Platform.select({ ios: "iOS", android: "Android", default: "Web" })} />
      </Appbar>
    </View>
  );
}

function DarkModeSwitch() {
  const dispatch = useDispatch();
  const darkMode = useSelector((s) => s.ui.darkMode);
  return (
    <View style={styles.themeSwitchContainer}>
      <Text accessibilityRole="header" style={{ marginRight: 8, fontWeight: "bold" }}>{darkMode ? "Dark" : "Light"}</Text>
      <Switch
        value={darkMode}
        onValueChange={() => dispatch(toggleDarkMode())}
        accessibilityLabel="Toggle dark mode"
        hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
      />
    </View>
  );
}

/********************
 * Todos Card - Active
 ********************/

function TodosCard() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.todos.items.filter((x) => !x.done));
  const [title, setTitle] = useState("");
  const { width } = useWindowDimensions();
  const numColumns = width >= 900 ? 2 : 1; // responsive list

  // Show banner whenever a todo is added
  const handleAddTodo = () => {
    if (!title.trim()) return;
    dispatch(addTodo(title.trim()));
    setTitle("");
    dispatch(showTodoBanner());
    setTimeout(() => dispatch(hideTodoBanner()), 2000); // auto-dismiss after 2s
  };

  return (
    <Card style={styles.card}>
      <Card.Title
        title="My Todos"
        subtitle="Tap Done when completed"
        left={(props) => <Avatar.Icon {...props} icon="check-circle-outline" />}
        titleStyle={styles.cardTitle}
        subtitleStyle={styles.cardSubtitle}
      />
      <Card.Content>
        <View style={styles.inputRow}>
          <TextInput
            style={styles.input}
            label="Add a new todo"
            value={title}
            onChangeText={setTitle}
            onSubmitEditing={handleAddTodo}
            returnKeyType="done"
            dense
            mode="outlined"
            theme={{ roundness: 8 }}
            autoCorrect={false}
            autoCapitalize="sentences"
          />
          <Button
            mode="contained"
            onPress={handleAddTodo}
            style={styles.addButton}
            contentStyle={{ height: 48 }}
            icon="plus"
            accessibilityLabel="Add todo"
          >
            Add
          </Button>
        </View>
        <Divider style={styles.divider} />

        <FlatList
          data={items}
          key={numColumns}
          numColumns={numColumns}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <Card style={[styles.todoItemCard, numColumns > 1 ? styles.todoItemCardTablet : null]}>
              <Card.Title
                title={item.title}
                subtitle={new Date(item.createdAt).toLocaleString()}
                left={(props) => <Avatar.Icon {...props} icon="circle-outline" />}
                titleStyle={styles.todoTitle}
                subtitleStyle={styles.todoSubtitle}
              />
              <Card.Actions>
                <Button
                  mode="outlined"
                  onPress={() => dispatch(toggleTodo(item.id))}
                  style={styles.doneButton}
                  accessibilityLabel="Mark todo as done"
                  icon="check"
                  textColor="#16a34a"
                >
                  Done
                </Button>
                <Button
                  onPress={() => dispatch(removeTodo(item.id))}
                  textColor="#d11"
                  icon="delete-outline"
                  accessibilityLabel="Remove todo"
                >
                  Remove
                </Button>
              </Card.Actions>
            </Card>
          )}
          ListEmptyComponent={
            <Text accessibilityLabel="Empty list" style={styles.emptyText}>
              No todos yet. Add your first!
            </Text>
          }
          showsVerticalScrollIndicator={false}
        />
        {items.length > 0 && (
          <Button
            style={styles.clearButton}
            mode="text"
            onPress={() => dispatch(clearTodos())}
            icon="close-circle-outline"
            textColor="#d11"
          >
            Clear All
          </Button>
        )}
      </Card.Content>
    </Card>
  );
}

/********************
 * Done Todos Card
 ********************/

function DoneTodosCard() {
  const dispatch = useDispatch();
  const items = useSelector((s) => s.todos.items.filter((x) => x.done));
  const { width } = useWindowDimensions();
  const numColumns = width >= 900 ? 2 : 1;

  if (items.length === 0) return null;

  return (
    <Card style={styles.doneCard}>
      <Card.Title
        title="Completed"
        subtitle="Undo to move back to active"
        left={(props) => <Avatar.Icon {...props} icon="check" />}
        titleStyle={styles.cardTitle}
        subtitleStyle={styles.cardSubtitle}
      />
      <Card.Content>
        <FlatList
          data={items}
          key={numColumns}
          numColumns={numColumns}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          renderItem={({ item }) => (
            <Card style={[styles.doneItemCard, numColumns > 1 ? styles.todoItemCardTablet : null]}>
              <Card.Title
                title={item.title}
                subtitle={new Date(item.createdAt).toLocaleString()}
                left={(props) => <Avatar.Icon {...props} icon="check" />}
                titleStyle={styles.todoTitle}
                subtitleStyle={styles.todoSubtitle}
              />
              <Card.Actions>
                <Button
                  mode="outlined"
                  onPress={() => dispatch(toggleTodo(item.id))}
                  accessibilityLabel="Undo done"
                  icon="undo"
                  textColor="#0ea5e9"
                  style={styles.undoButton}
                >
                  Undo
                </Button>
                <Button
                  onPress={() => dispatch(removeTodo(item.id))}
                  textColor="#d11"
                  icon="delete-outline"
                  accessibilityLabel="Remove done todo"
                >
                  Remove
                </Button>
              </Card.Actions>
            </Card>
          )}
          ListEmptyComponent={
            <Text accessibilityLabel="No done todos" style={styles.emptyText}>
              No completed todos.
            </Text>
          }
          showsVerticalScrollIndicator={false}
        />
        <Button
          style={styles.clearButton}
          mode="text"
          onPress={() => dispatch(clearDoneTodos())}
          icon="close-circle-outline"
          textColor="#d11"
        >
          Clear All Done
        </Button>
      </Card.Content>
    </Card>
  );
}

/********************
 * Styles — mobile‑first, adapt on tablets, polished look
 ********************/
const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "transparent" },
  containerTablet: { paddingHorizontal: 32, paddingTop: 8 },
  header: {
    borderBottomWidth: 0,
    elevation: 4,
    backgroundColor: "#0f172a",
  },
  headerTitle: {
    fontWeight: "bold",
    fontSize: 22,
    color: "#f1f5f9",
    letterSpacing: 1,
  },
  banner: {
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 10,
    elevation: 2,
    backgroundColor: "#fef9c3",
  },
  bannerSuccess: {
    marginHorizontal: 12,
    marginTop: 12,
    borderRadius: 10,
    elevation: 2,
    backgroundColor: "#bbf7d0",
  },
  content: { flex: 1, padding: 10 },
  contentTablet: { flexDirection: "row", gap: 24 },
  column: { flex: 1, maxWidth: 900, alignSelf: "center" },
  columnTablet: { flex: 1 },
  card: {
    marginBottom: 18,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#fff",
    elevation: 4,
    shadowColor: "#000",
    shadowOpacity: 0.04,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 2 },
  },
  doneCard: {
    marginBottom: 18,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: "#f1f5f9",
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.03,
    shadowRadius: 5,
    shadowOffset: { width: 0, height: 1 },
  },
  cardTitle: { fontWeight: "bold", fontSize: 18 },
  cardSubtitle: { fontSize: 14, color: "#888" },
  inputRow: { flexDirection: "row", alignItems: "center", gap: 10, marginBottom: 6 },
  input: { flex: 1, backgroundColor: "#f9fafb" },
  addButton: { borderRadius: 8, marginLeft: 4, minWidth: 80 },
  divider: { marginVertical: 12 },
  listContainer: { gap: 10 },
  todoItemCard: {
    flex: 1,
    marginRight: 0,
    marginBottom: 4,
    borderRadius: 12,
    elevation: 1,
    backgroundColor: "#f8fafc",
  },
  todoItemCardTablet: { marginRight: 10 },
  doneItemCard: {
    flex: 1,
    marginRight: 0,
    marginBottom: 4,
    borderRadius: 12,
    elevation: 1,
    backgroundColor: "#e0f2fe",
  },
  todoTitle: { fontSize: 16, fontWeight: "500" },
  todoSubtitle: { fontSize: 13, color: "#64748b" },
  doneButton: {
    borderRadius: 8,
    marginRight: 8,
    borderColor: "#16a34a"
  },
  undoButton: {
    borderRadius: 8,
    marginRight: 8,
    borderColor: "#0ea5e9"
  },
  clearButton: {
    marginTop: 8,
    alignSelf: "flex-end",
    borderRadius: 6,
  },
  emptyText: {
    textAlign: "center",
    color: "#94a3b8",
    marginVertical: 18,
    fontSize: 16,
  },
  themeSwitchContainer: {
    flexDirection: "row",
    alignItems: "center",
    paddingRight: 16,
    marginRight: 8,
  },
  footer: {
    justifyContent: "center",
    backgroundColor: "#0f172a",
    elevation: 4,
  },
});