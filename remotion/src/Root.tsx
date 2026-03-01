import { Composition } from "remotion";
import { BarInventoryVideo } from "./BarInventoryVideo";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="BarInventoryVideo"
      component={BarInventoryVideo}
      durationInFrames={900}
      fps={30}
      width={900}
      height={1600}
    />
  );
};
