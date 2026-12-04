import {
  Apple,
  BookOpen,
  Brain,
  Footprints,
  HeartHandshake,
  Moon,
  Shapes,
  Smile,
  Waves,
  type LucideIcon,
} from "lucide-react";
import type { AreaId } from "@/data/types";

export interface AreaMeta {
  id: AreaId;
  name: string;
  short: string;
  color: string; // bar / chart colour
  soft: string; // tinted background
  ink: string; // text-safe shade on white
  ring: string; // border tint
  icon: LucideIcon;
  questionnaire: boolean; // has a parent questionnaire today
  assessment: boolean; // practitioner assessment with codes
  specialist: string; // who usually works on it
}

export const AREAS: Record<AreaId, AreaMeta> = {
  parent: {
    id: "parent", name: "Parent Connection", short: "Connection",
    color: "#E62291", soft: "#FDEAF4", ink: "#B0136C", ring: "#F7BEDC",
    icon: HeartHandshake, questionnaire: true, assessment: false, specialist: "Parent coach",
  },
  sleep: {
    id: "sleep", name: "Sleep", short: "Sleep",
    color: "#B935E6", soft: "#F5E8FC", ink: "#8A1DB3", ring: "#E3C0F5",
    icon: Moon, questionnaire: true, assessment: false, specialist: "Parent coach",
  },
  nutrition: {
    id: "nutrition", name: "Nutrition", short: "Nutrition",
    color: "#28DFB1", soft: "#E3FAF3", ink: "#0B8A6B", ring: "#AEEFDD",
    icon: Apple, questionnaire: true, assessment: false, specialist: "Nutrition practitioner",
  },
  social: {
    id: "social", name: "Social & Emotional", short: "Social",
    color: "#FFC219", soft: "#FFF6DB", ink: "#9A6E00", ring: "#FFE49A",
    icon: Smile, questionnaire: true, assessment: false, specialist: "Parent coach",
  },
  motor: {
    id: "motor", name: "Motor & Movement", short: "Movement",
    color: "#3B54F4", soft: "#E8ECFE", ink: "#2238C8", ring: "#BFC9FB",
    icon: Footprints, questionnaire: true, assessment: true, specialist: "Movement practitioner",
  },
  literacy: {
    id: "literacy", name: "Literacy", short: "Literacy",
    color: "#8B7CF6", soft: "#EFECFE", ink: "#5B48D6", ring: "#D2CBFB",
    icon: BookOpen, questionnaire: false, assessment: true, specialist: "Education practitioner",
  },
  numeracy: {
    id: "numeracy", name: "Numeracy", short: "Numeracy",
    color: "#38A8E8", soft: "#E4F3FC", ink: "#1477B0", ring: "#B5DDF5",
    icon: Shapes, questionnaire: false, assessment: true, specialist: "Education practitioner",
  },
  cognition: {
    id: "cognition", name: "Cognition", short: "Cognition",
    color: "#F59A6B", soft: "#FEEFE7", ink: "#B65A28", ring: "#FAD1BB",
    icon: Brain, questionnaire: false, assessment: true, specialist: "Cognition practitioner",
  },
  sensory: {
    id: "sensory", name: "Sensory", short: "Sensory",
    color: "#7FB38A", soft: "#EBF4ED", ink: "#3F7A4C", ring: "#C6E0CB",
    icon: Waves, questionnaire: false, assessment: true, specialist: "Sensory practitioner",
  },
};

export const AREA_ORDER: AreaId[] = [
  "parent", "sleep", "nutrition", "social", "motor", "literacy", "numeracy", "cognition", "sensory",
];

export const SCREENER_AREAS: AreaId[] = ["parent", "sleep", "nutrition", "social", "motor"];

export const RATING_LABELS: Record<number, string> = {
  1: "Rarely",
  2: "Some of the time",
  3: "Most of the time",
  4: "Always",
};

export const area = (id: AreaId) => AREAS[id];
