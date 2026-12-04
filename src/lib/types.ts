export type RepoSourceMode = 'local' | 'github';

export interface GitHubConfig {
  owner: string;
  repo: string;
  branch: string;
  gamesPath: string;
}

export interface RepoConfig {
  source: RepoSourceMode;
  gamesPath: string;
  github: GitHubConfig;
}

export interface GameFile {
  name: string;
  path: string;
  size: number;
  updatedAt: string | null;
  isEntry: boolean;
}

export interface GameEntry {
  id: string;
  folderName: string;
  title: string;
  description: string | null;
  version: string | null;
  entryFile: string | null;
  playUrl: string | null;
  coverUrl: string | null;
  bannerUrl: string | null;
  folderPath: string;
  updatedAt: string | null;
  fileCount: number;
  totalSize: number;
  files: GameFile[];
  githubUrl: string | null;
}

export interface GamesResponse {
  source: RepoSourceMode;
  gamesPath: string;
  github: GitHubConfig | null;
  syncedAt: string;
  games: GameEntry[];
}

export type LauncherView = 'library' | 'all-games' | 'repo';
