// The browser tab's title: "SWE Handbook | Study". React moves <title> into
// the document's <head>. Only one should be on screen at a time: each route
// sets its page's (see Page), and ErrorPage sets its own.
function PageTitle({ name }: { name: string }) {
  return <title>{`SWE Handbook | ${name}`}</title>;
}

export default PageTitle;
