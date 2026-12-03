import { useParams, useNavigate } from "react-router";
import axios from "axios";
import { Spinner } from '@heroui/react';
import { EditorComponent } from '../components/Editor';
import { useEffect, useState } from "react";

export const CodeEditor = () => {
  const [loader, setLoader] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [editorText, setEditorText] = useState<string>("");
  const [codebase, setCodebase] = useState<Map<string, string>>(new Map());
  const [selectedFile, setSelectedFile] = useState<string | null>(null);
  const [fileExists, setFileExists] = useState<boolean>(false);
  const [existingFiles, setExistingFiles] = useState<string[]>([]);
  const { username, userId, lang } = useParams<{
    userId: string;
    lang: string;
    username: string;
  }>();

  useEffect(() => {

    const getFiles = async (url: string) => {

      const textExtensions = [
        ".ts", ".tsx", ".js", ".jsx",
        ".json", ".html", ".css",
        ".md", ".txt",
        ".go", ".mod", ".sum",
        ".py", ".java", ".c", ".cpp",
        ".h", ".hpp",
        ".yaml", ".yml",
        ".toml", ".env",
        ".sh"
      ];

      const textFileNames = [
        ".gitignore",
        "Dockerfile",
        "Makefile"
      ];

      const binaryExtensions = [
        ".png", ".jpg", ".jpeg", ".gif",
        ".webp", ".ico",
        ".pdf",
        ".zip", ".gz", ".tar",
        ".woff", ".woff2", ".ttf",
        ".mp3", ".mp4"
      ];

      const mp = new Map<string, string>();
      const parsedUrl = new URL(url);
      const filePath = decodeURIComponent(
        parsedUrl.pathname.slice(1)
      );
      const lowerPath = filePath.toLowerCase();
      const txt = await axios.get(url, { responseType: "arraybuffer" });
      const contentType = String(txt.headers["content-type"]) || "";

      const hasTextMimeType =
        contentType.startsWith("text/") ||
        contentType.includes("application/json") ||
        contentType.includes("application/javascript") ||
        contentType.includes("application/xml");

      const hasTextExtension =
        textExtensions.some(ext => lowerPath.endsWith(ext)) ||
        textFileNames.some(name => lowerPath.endsWith(name.toLowerCase()));

      const hasBinaryExtension =
        binaryExtensions.some(ext => lowerPath.endsWith(ext));

      const isTextFile =
        !hasBinaryExtension &&
        (hasTextMimeType || hasTextExtension);

      if (!isTextFile) {
        console.log("Skipping binary file:", filePath, contentType);
        return null;
      }

      const content = new TextDecoder("utf-8").decode(txt.data);


      mp.set(filePath, content);
      // const payl1 = url.split('/');
      // const payl2 = payl1[4];
      // let fileName = "";

      // let i = 0;
      // while (payl2[i] != '?') {
      //   if (payl2[i] == '?') break;
      //   fileName += payl2[i];
      //   i++;
      // }

      // const txt = await axios.get(url);
      // mp.set(fileName, txt.data);
      return mp;
    }

    const fetchData = async () => {
      try {
        setLoader(true);
        setError(null);

        // Get presigned URLs
        const response = await axios.post(
          `${import.meta.env.VITE_BACKEND_URL}/base-folders`,
          { username, lang, userId },
          { headers: { 'Content-Type': 'application/json' } }
        );

        if(response.status==202){
          // const existingFiles: string[] = response.data.existingFiles;
          setExistingFiles(response.data.data);
          setFileExists(true);
          return;

        }
        
        const presignedUrls: string[] = response.data.data;


        const mp = new Map<string, string>();
        const promises = presignedUrls.map((url) => {
          return getFiles(url);
        })
        const res = await Promise.all(promises);
        res.forEach((temp) => {
          if (!temp) return;
          temp.forEach((val, key) => {
            mp.set(key, val);
          });
        });
        // for (const url of presignedUrls) {
        //   const temp = await getFiles(url);
        //   temp.forEach((val, key) => {
        //     mp.set(key, val)
        //   })
        // }

        setCodebase(mp);
        const first = mp.entries().next().value;
        if (!first) return;
        setSelectedFile(first[0]);
        setEditorText(first[1]);
        // setSelectedFile(mp.)
        setLoader(false);
      } catch (error) {
        console.error('Error:', error);
        setError('Failed to load files');
        setLoader(false);
      }finally{
        setLoader(false);
      }
    };

    fetchData();

  }, [lang, userId,username]);

  const handleFileClick = (key: string, val: string) => {
    setEditorText(val);
    setSelectedFile(key);
  }

  const getEditorLanguage = (filename: string | undefined) => {
    if (!filename) return "plaintext";

    const extension = filename.split(".").pop()?.toLowerCase();

    switch (extension) {
      case "js":
      case "jsx":
        return "javascript";

      case "ts":
      case "tsx":
        return "typescript";

      case "md":
        return "markdown";

      case "go":
        return "go";

      case "css":
        return "css";

      case "html":
        return "html";

      case "c":
        return "c";

      case "cpp":
      case "cc":
      case "cxx":
        return "cpp";

      case "py":
        return "python";

      case "json":
        return "json";

      case "yaml":
      case "yml":
        return "yaml";

      case "sh":
        return "shell";

      default:
        return "plaintext";
    }
  };

  if (!userId || !lang) {
    return <div>Invalid URL</div>;
  }

  if (error) {
    return <div>
      {error}
    </div>
  }

  return (
    <main className="w-screen h-screen bg-black text-white flex justify-center items-center">
    {
      fileExists ? <ExistingFiles existingFiles={existingFiles} username={username!} userId={userId}/> : loader ? <Spinner/> : (
        <div className="p-4 w-full h-full flex gap-2">
          <div className="w-[20vw] py-2 px-5 h-full border border-white flex flex-col gap-1 overflow-y-auto">
            {Array.from(codebase?.entries()).map(([key, val], ind) => (
              <button key={ind} onClick={() => handleFileClick(key, val)} className={`${selectedFile === key ? 'bg-gray-950' : ''} rounded-sm bg-gray-900 p-2 hover:cursor-pointer text-sm`}>{key}</button>
            ))}

          </div>
          <div className="w-[80vw] py-2 px-5 h-full border border-white flex flex-col overflow-y-auto">
            <EditorComponent
              value={editorText}
              language={getEditorLanguage(String(selectedFile))} />
          </div>
        </div>
      )
    }
      {/* {loader ? (
        <Spinner />
      ) : (
        <div className="p-4 w-full h-full flex gap-2">
          <div className="w-[20vw] py-2 px-5 h-full border border-white flex flex-col gap-1 overflow-y-auto">
            {Array.from(codebase?.entries()).map(([key, val], ind) => (
              <button key={ind} onClick={() => handleFileClick(key, val)} className={`${selectedFile === key ? 'bg-gray-950' : ''} rounded-sm bg-gray-900 p-2 hover:cursor-pointer text-sm`}>{key}</button>
            ))}

          </div>
          <div className="w-[80vw] py-2 px-5 h-full border border-white flex flex-col overflow-y-auto">
            <EditorComponent
              value={editorText}
              language={getEditorLanguage(String(selectedFile))} />
          </div>
        </div>
      )} */}
    </main>
  );
};

interface ExistingFilesProps {
  existingFiles: string[];
  username: string;
  userId: string;
}

const ExistingFiles = ({
  existingFiles,
  username,
  userId,
}: ExistingFilesProps) => {
  const navigate = useNavigate();

  const handleFolderClick = (folderName: string) => {
    navigate(
      `/${encodeURIComponent(username)}/${encodeURIComponent(userId)}/${encodeURIComponent(folderName)}`
    );
  };

  const workspaces = [
  ...new Set(
    existingFiles
      .map((path) => path.split("/")[1])
      .filter(Boolean)
  ),
];

  return (
    <main className="w-screen min-h-screen bg-[#09090b] text-white flex justify-center items-center p-6">

      <div className="w-full max-w-lg border border-gray-800 bg-[#111113] rounded-xl p-6 shadow-2xl">

        {/* Header */}
        <div className="mb-6">
          <h1 className="text-xl font-semibold tracking-tight">
            Your Workspaces
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            Select a workspace to continue coding.
          </p>
        </div>

        {/* Folder list */}
        <div className="flex flex-col gap-2">

          {existingFiles.length > 0 ? (
            workspaces.map((folderName) => (
              <button
                key={folderName}
                onClick={() => handleFolderClick(folderName)}
                className="w-full flex items-center justify-between p-4 rounded-lg border border-gray-800 bg-[#18181b] hover:bg-[#222226] hover:border-gray-600 transition-all duration-200 group text-left"
              >
                <div className="flex items-center gap-3">

                  {/* Folder icon */}
                  <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center text-xl">
                    📁
                  </div>

                  <div>
                    <p className="text-sm font-medium text-gray-200 group-hover:text-white">
                      {folderName}
                    </p>
                    <p className="text-xs text-gray-500 mt-1">
                      Workspace
                    </p>
                  </div>

                </div>

                <span className="text-gray-600 group-hover:text-white group-hover:translate-x-1 transition-all">
                  →
                </span>
              </button>
            ))
          ) : (
            <p className="text-center text-sm text-gray-500 py-10">
              No existing workspaces found.
            </p>
          )}

        </div>

        {/* Footer */}
        <div className="mt-6 pt-4 border-t border-gray-800">
          <p className="text-xs text-gray-600 text-center">
            Codenest · Your development workspaces
          </p>
        </div>

      </div>
    </main>
  );
};

export default ExistingFiles;