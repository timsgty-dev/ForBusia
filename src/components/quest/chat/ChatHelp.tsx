import { schoolTexts as T } from "../../../config/questSchool";
import { Memo, School, type HelpState } from "../school/School";
import { chatCourse } from "./ChatLessons";
import { Sheet } from "./ChatSheets";

/** The memo and the lessons; works over the house and over a talk. */
export function ChatHelp({ state, onChange, onTour }: { state: HelpState; onChange: (next: HelpState) => void; onTour?: () => void }) {
  if (!state) return null;
  const close = () => onChange(null);
  if (state.lesson) return <School course={chatCourse} start={state.lesson} single={state.single} onClose={close} />;
  return (
    <Sheet title={T.memoTitle} onClose={close}>
      <Memo course={chatCourse} onChange={onChange} onTour={onTour} />
    </Sheet>
  );
}
