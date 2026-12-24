export type Subject = "Math" | "Science" | "CS";
export type LinkKind = "arxiv" | "repo" | "journal" | "article" | "video" | "source";

export interface PostLink {
  url: string;
  kind: LinkKind;
  label: string;
}

export interface Post {
  id: string;
  username: string;
  name: string;
  subject: Subject;
  createdAt: string;
  likes: number;
  reposts: number;
  quotes: number;
  replies: number;
  views: number;
  text: string;
  links: PostLink[];
}
