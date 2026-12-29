// Says on the last screen why an ad was not published.
// `errors` looks like { field: "message" } or { field: ["message"] }.
export function PublishErrors({ errors, onFix }) {
  const names = Object.keys(errors || {}).filter((name) => errors[name]);
  if (!names.length) return null;

  return (
    <div role="alert" className="mt-4 p-3 border border-red-500 rounded-[6px] bg-red-50">
      <p className="text-red-600 font-semibold mb-1">Your ad was not published:</p>
      <ul className="list-disc pl-5 mb-0 text-red-600 text-sm break-words">
        {names.map((name) => (
          <li key={name}>{[].concat(errors[name])[0]}</li>
        ))}
      </ul>
      {onFix && (
        <button type="button" onClick={onFix} className="mt-2 text-[#565ABF] font-semibold underline">
          Go back and fix this
        </button>
      )}
    </div>
  );
}

// Lets the user carry on without an image that was refused.
export function SkipImage({ show, onSkip }) {
  if (!show) return null;
  return (
    <button type="button" onClick={onSkip} className="text-[#565ABF] text-sm font-semibold underline">
      Continue without this image
    </button>
  );
}
