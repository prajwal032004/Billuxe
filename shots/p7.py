import re
p="src/components/editor.tsx"; L=open(p,encoding="utf-8").read().split("\n")
for i in list(range(49,67))+[136]:
    L[i]=re.sub(r'(?<![\w-])max-sm:(?!text-base)','@max-xl:',L[i]); L[i]=re.sub(r'(?<![\w-])sm:(?!p-5)','@xl:',L[i])
L[135]=L[135].replace('panel p-4 sm:p-5','panel @container p-4 sm:p-5')
open(p,"w",encoding="utf-8",newline="\n").write("\n".join(L))
s=open("src/components/landing.tsx",encoding="utf-8").read()
s=s.replace(", Users, X, type",", Users, type"); open("src/components/landing.tsx","w",encoding="utf-8",newline="\n").write(s)
p="src/components/settings.tsx"; s=open(p,encoding="utf-8").read()
s=s.replace('''      <Section title="Restore points"''','''      <Section title="Storage on this device" action={kept && kept.state !== "kept" ? <Btn sm onClick={() => void keepStorage().then(setKept)}>Allow storage</Btn> : undefined}>{kept && <><p className="font-medium text-white">{kept.state === "kept" ? "Protected" : kept.state === "soft" ? "Saving, not yet protected" : "Blocked"}</p><p className="mt-1 max-w-xl text-silver">{keptText(kept)}</p>{kept.room > 0 && <p className="mt-3 text-[13px] tabular-nums text-fog">Using {bytes(kept.used)} of {bytes(kept.room)} available</p>}</>}</Section>
      <Section title="Restore points"''',1)
s=s.replace('[use, setUse] = useState("");','[kept, setKept] = useState<Kept | null>(null);',1)
s=re.sub(r'load\(\); navigator\.storage\?\.estimate.*?\}, \[\]\);','load(); void storageState().then(setKept); }, []);',s,1).replace("{n(data)}. {use}</p>","{n(data)}</p>",1)
s=re.sub(r'(import [^\n]*from "@/lib/)',r'import { bytes, keepStorage, storageState, type Kept } from "@/lib/keep";\nimport { keptText } from "./start";\n\1',s,1)
open(p,"w",encoding="utf-8",newline="\n").write(s)
