import "../../../src/styles.css";

export default function Layout({ children }) {
  return (
    <html lang="zh-Hans">
      <body style={{ colorScheme: "dark", "--verify-body": "preserved" }}>
        {children}
      </body>
    </html>
  );
}
