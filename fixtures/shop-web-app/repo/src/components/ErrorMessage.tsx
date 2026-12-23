export function ErrorMessage({ error }: { error: Error }) {
  return (
    <p className="error-message" role="alert">
      Something went wrong: {error.message}
    </p>
  );
}
