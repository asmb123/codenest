import { useEffect, useState, type ChangeEvent } from "react";
import { useNavigate } from "react-router";
import { authClient } from "../utils/auth-client";

export function ProfileCompletion() {
    const navigate = useNavigate();
    const { data: session, isPending } = authClient.useSession();
    const [username, setUsername] = useState("");
    const [error, setError] = useState<string | null>(null);
    const [isSaving, setIsSaving] = useState(false);

    useEffect(() => {
        if (!isPending && session?.user.name?.trim()) {
            navigate("/home", { replace: true });
        }
    }, [isPending, navigate, session?.user.name]);

    const handleSubmit = async (event: ChangeEvent<HTMLFormElement>) => {
        event.preventDefault();
        const name = username.trim();
        if (!name) {
            setError("Please enter a username");
            return;
        }

        setError(null);
        setIsSaving(true);
        try {
            const { error: updateError } = await authClient.updateUser({ name });
            if (updateError) {
                setError(updateError.message ?? "Unable to save your username");
                return;
            }
            navigate("/home", { replace: true });
        } catch (requestError) {
            setError(requestError instanceof Error ? requestError.message : "Unable to save your username");
        } finally {
            setIsSaving(false);
        }
    };

    if (isPending) {
        return <div className="bg-black text-white text-2xl w-screen h-screen flex justify-center items-center">Fetching user details...</div>;
    }

    return (
        <main className="bg-black text-white w-screen h-screen flex flex-col justify-center items-center">
            <form onSubmit={handleSubmit} className="w-[60vw] md:w-[30vw] h-[40vh] border border-white flex flex-col justify-center items-center gap-3">
                <h1 className="text-2xl">Complete your profile</h1>
                <label htmlFor="username">Choose a username</label>
                <input
                    id="username"
                    name="username"
                    type="text"
                    autoComplete="nickname"
                    value={username}
                    onChange={(event) => setUsername(event.target.value)}
                    className="border border-white p-1"
                    required
                />
                {error && <p role="alert">{error}</p>}
                <button className="p-2 border border-white" type="submit" disabled={isSaving}>
                    {isSaving ? "Saving..." : "Continue"}
                </button>
            </form>
        </main>
    );
}
