export default function AdminLoading() {
  return <div className="animate-pulse space-y-6"><div className="h-14 w-72 rounded-2xl bg-primary/10" /><div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({length:8},(_,index)=><div key={index} className="h-28 rounded-2xl bg-white" />)}</div><div className="h-80 rounded-2xl bg-white" /></div>;
}
