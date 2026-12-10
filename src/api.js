import { initializeApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword
} from "firebase/auth";
import {
  getFirestore,
  collection,
  doc,
  getDoc,
  getDocs,
  addDoc,
  updateDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  Timestamp
} from "firebase/firestore";
import { getStorage, ref, uploadBytes, getDownloadURL } from "firebase/storage";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "demo-api-key",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "demo.firebaseapp.com",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "demo-project",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "demo.appspot.com",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "000000000000",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || "1:000000000000:web:000000000000"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);

const usersRef = collection(db, "users");
const conversationsRef = collection(db, "conversations");

export { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword };

const fetchUser = async userId => {
  const snapshot = await getDoc(doc(usersRef, userId));
  if (snapshot.exists()) {
    return { ...snapshot.data(), id: snapshot.id };
  }
  throw new Error("No such document!");
};

export const fetchProfile = () => fetchUser(auth.currentUser.uid);

export const updateStatus = status =>
  updateDoc(doc(usersRef, auth.currentUser.uid), { status });

export const updateProfile = async profile => {
  const { uid } = auth.currentUser;
  const q = query(conversationsRef, where("membersId", "array-contains", uid));
  const querySnapshot = await getDocs(q);
  const conversations = [];
  querySnapshot.forEach(snapshot =>
    conversations.push({ ...snapshot.data(), id: snapshot.id })
  );
  const promises = conversations.map(conversation =>
    updateDoc(doc(conversationsRef, conversation.id), {
      members: conversation.members.map(member =>
        member.id === uid ? { ...member, ...profile } : member
      )
    })
  );
  return Promise.all([
    updateDoc(doc(usersRef, auth.currentUser.uid), profile),
    ...promises
  ]);
};

export const uploadAvatar = async avatar => {
  const ext = avatar.name ? avatar.name.split(".").pop() : "jpg";
  const fileName = `${auth.currentUser.uid}.${ext}`;
  const avatarRef = ref(storage, `avatars/${fileName}`);
  await uploadBytes(avatarRef, avatar);
  const url = await getDownloadURL(avatarRef);
  await updateProfile({ avatarURL: url });
  return url;
};

export const fetchContacts = async () => {
  const querySnapshot = await getDocs(usersRef);
  const users = [];
  const { uid } = auth.currentUser;
  querySnapshot.forEach(
    snapshot =>
      snapshot.id !== uid && users.push({ ...snapshot.data(), id: snapshot.id })
  );
  return users;
};

export const fetchPersonalConversations = (successCallback, errorCallback) => {
  const q = query(
    conversationsRef,
    where("membersId", "array-contains", auth.currentUser.uid),
    where("member_count", "==", 2),
    orderBy("lastTimestamp", "desc")
  );
  return onSnapshot(
    q,
    querySnapshot => {
      const conversations = [];
      const { uid } = auth.currentUser;
      querySnapshot.forEach(snapshot => {
        const { members, lastFrom, lastMessage, lastTimestamp } = snapshot.data();
        const partner = members.find(member => member.id !== uid);
        conversations.push({
          id: snapshot.id,
          members,
          my: lastFrom === uid,
          name: partner.name,
          avatar: partner.avatarURL,
          lastMessage,
          lastTimestamp: lastTimestamp && lastTimestamp.toDate()
        });
      });
      successCallback(conversations);
    },
    error => errorCallback(error)
  );
};

export const fetchGroupConversations = (successCallback, errorCallback) => {
  const q = query(
    conversationsRef,
    where("membersId", "array-contains", auth.currentUser.uid),
    where("member_count", ">", 2),
    orderBy("member_count"),
    orderBy("lastTimestamp", "desc")
  );
  return onSnapshot(
    q,
    querySnapshot => {
      const conversations = [];
      const { uid } = auth.currentUser;
      querySnapshot.forEach(snapshot => {
        const {
          name,
          members,
          lastFrom,
          avatarURL,
          lastMessage,
          lastTimestamp
        } = snapshot.data();
        conversations.push({
          id: snapshot.id,
          name,
          members,
          my: lastFrom === uid,
          avatar: avatarURL,
          lastMessage,
          lastTimestamp: lastTimestamp && lastTimestamp.toDate()
        });
      });
      successCallback(conversations);
    },
    error => errorCallback(error)
  );
};

export const fetchMessages = (conversation, successCallback, errorCallback) => {
  const messagesRef = collection(conversationsRef, conversation.id, "messages");
  const q = query(messagesRef, orderBy("timestamp"));
  return onSnapshot(
    q,
    querySnapshot => {
      const messages = [];
      const { uid } = auth.currentUser;
      querySnapshot.forEach(snapshot => {
        const { from, text, timestamp } = snapshot.data();
        const partner = conversation.members.find(member => member.id === from);
        messages.push({
          id: snapshot.id,
          from,
          my: from === uid,
          avatar: partner && partner.avatarURL,
          timestamp: timestamp.toDate(),
          text
        });
      });
      successCallback(messages);
    },
    error => errorCallback(error)
  );
};

export const getConversationByPartnerId = async partner => {
  const q = query(
    conversationsRef,
    where("membersId", "array-contains", auth.currentUser.uid)
  );
  const querySnapshot = await getDocs(q);
  let conversation;
  querySnapshot.forEach(snapshot => {
    const data = snapshot.data();
    if (data.membersId.includes(partner.id)) {
      conversation = { ...data, id: snapshot.id };
    }
  });
  return conversation;
};

export const createConversation = async partner => {
  const curUser = await fetchUser(auth.currentUser.uid);
  const { uid } = auth.currentUser;
  const members = [
    { id: uid, name: curUser.name, avatarURL: curUser.avatarURL },
    { id: partner.id, name: partner.name, avatarURL: partner.avatarURL }
  ];
  const created = await addDoc(conversationsRef, {
    members,
    member_count: 2,
    membersId: [uid, partner.id]
  });
  return {
    id: created.id,
    members,
    name: partner.name,
    avatar: partner.avatarURL
  };
};

export const addMessage = async (conversationId, text) => {
  const { uid } = auth.currentUser;
  const timestamp = Timestamp.fromDate(new Date());
  const messagesRef = collection(conversationsRef, conversationId, "messages");
  await addDoc(messagesRef, { from: uid, text, timestamp });
  return updateDoc(doc(conversationsRef, conversationId), {
    lastFrom: uid,
    lastMessage: text,
    lastTimestamp: timestamp
  });
};
