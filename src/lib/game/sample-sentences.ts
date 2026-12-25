import type { Sentence } from "./types";

// Built-in practice sentences, used until sentences from the teacher's document are available.
export const SAMPLE_SENTENCES: Sentence[] = [
  {
    id: "s1",
    ko: "나는 매일 아침 커피를 마신다.",
    end: ".",
    chunks: [
      { text: "I", role: "S" },
      { text: "drink", role: "V" },
      { text: "coffee", role: "O" },
      { text: "every morning", role: "M" },
    ],
  },
  {
    id: "s2",
    ko: "그녀는 피아노를 칠 수 있다.",
    end: ".",
    chunks: [
      { text: "she", role: "S" },
      { text: "can", role: "AUX" },
      { text: "play", role: "V" },
      { text: "the piano", role: "O" },
    ],
  },
  {
    id: "s3",
    ko: "그 영화는 나를 슬프게 만들었다.",
    end: ".",
    chunks: [
      { text: "the movie", role: "S" },
      { text: "made", role: "V" },
      { text: "me", role: "O" },
      { text: "sad", role: "OC" },
    ],
  },
  {
    id: "s4",
    ko: "우리는 그를 리더라고 부른다.",
    end: ".",
    chunks: [
      { text: "we", role: "S" },
      { text: "call", role: "V" },
      { text: "him", role: "O" },
      { text: "our leader", role: "OC" },
    ],
  },
  {
    id: "s5",
    ko: "너는 방을 깨끗하게 유지해야 한다.",
    end: ".",
    chunks: [
      { text: "you", role: "S" },
      { text: "should", role: "AUX" },
      { text: "keep", role: "V" },
      { text: "your room", role: "O" },
      { text: "clean", role: "OC" },
    ],
  },
  {
    id: "s6",
    ko: "비가 오면 나는 집에 있을 것이다.",
    end: ".",
    chunks: [
      { text: "if", role: "CONJ" },
      { text: "it", role: "S" },
      { text: "rains,", role: "V" },
      { text: "I", role: "S" },
      { text: "will", role: "AUX" },
      { text: "stay", role: "V" },
      { text: "home", role: "M" },
    ],
  },
  {
    id: "s7",
    ko: "내 친구가 나에게 선물을 주었다.",
    end: ".",
    chunks: [
      { text: "my friend", role: "S" },
      { text: "gave", role: "V" },
      { text: "me", role: "IO" },
      { text: "a present", role: "DO" },
    ],
  },
  {
    id: "s8",
    ko: "그는 의사가 되었다.",
    end: ".",
    chunks: [
      { text: "he", role: "S" },
      { text: "became", role: "V" },
      { text: "a doctor", role: "C" },
    ],
  },
  {
    id: "s9",
    ko: "그들은 내일 그 일을 끝낼 것이다.",
    end: ".",
    chunks: [
      { text: "they", role: "S" },
      { text: "will", role: "AUX" },
      { text: "finish", role: "V" },
      { text: "the work", role: "O" },
      { text: "tomorrow", role: "M" },
    ],
  },
  {
    id: "s10",
    ko: "선생님은 우리가 영어로 말하기를 원하신다.",
    end: ".",
    chunks: [
      { text: "the teacher", role: "S" },
      { text: "wants", role: "V" },
      { text: "us", role: "O" },
      { text: "to speak English", role: "OC" },
    ],
  },
  {
    id: "s11",
    ko: "내가 어렸을 때 우리는 부산에 살았다.",
    end: ".",
    chunks: [
      { text: "when", role: "CONJ" },
      { text: "I", role: "S" },
      { text: "was", role: "V" },
      { text: "young,", role: "C" },
      { text: "we", role: "S" },
      { text: "lived", role: "V" },
      { text: "in Busan", role: "M" },
    ],
  },
  {
    id: "s12",
    ko: "나는 그 문을 열 수 없었다.",
    end: ".",
    chunks: [
      { text: "I", role: "S" },
      { text: "could not", role: "AUX" },
      { text: "open", role: "V" },
      { text: "the door", role: "O" },
    ],
  },
];
