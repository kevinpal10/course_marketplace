// Hand-authored to match supabase/migrations/*.sql. Once the schema is
// applied to a running Supabase instance, regenerate with:
//   npx supabase gen types typescript --local > src/lib/supabase/database.types.ts

export type CourseStatus = "draft" | "published";

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          display_name: string;
          created_at: string;
        };
        Insert: {
          id: string;
          display_name: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          display_name?: string;
          created_at?: string;
        };
        Relationships: [];
      };
      courses: {
        Row: {
          id: string;
          instructor_id: string;
          title: string;
          description: string;
          category: string;
          status: CourseStatus;
          created_at: string;
        };
        Insert: {
          id?: string;
          instructor_id: string;
          title: string;
          description?: string;
          category: string;
          status?: CourseStatus;
          created_at?: string;
        };
        Update: {
          id?: string;
          instructor_id?: string;
          title?: string;
          description?: string;
          category?: string;
          status?: CourseStatus;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "courses_instructor_id_profiles_fkey";
            columns: ["instructor_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      lessons: {
        Row: {
          id: string;
          course_id: string;
          title: string;
          position: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          title: string;
          position?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          title?: string;
          position?: number;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "lessons_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      lesson_content: {
        Row: {
          lesson_id: string;
          body: string;
          video_url: string | null;
        };
        Insert: {
          lesson_id: string;
          body?: string;
          video_url?: string | null;
        };
        Update: {
          lesson_id?: string;
          body?: string;
          video_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: "lesson_content_lesson_id_fkey";
            columns: ["lesson_id"];
            isOneToOne: true;
            referencedRelation: "lessons";
            referencedColumns: ["id"];
          },
        ];
      };
      enrollments: {
        Row: {
          id: string;
          course_id: string;
          student_id: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          student_id: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          student_id?: string;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "enrollments_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
        ];
      };
      reviews: {
        Row: {
          id: string;
          course_id: string;
          student_id: string;
          rating: number;
          comment: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          course_id: string;
          student_id: string;
          rating: number;
          comment?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          course_id?: string;
          student_id?: string;
          rating?: number;
          comment?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "reviews_course_id_fkey";
            columns: ["course_id"];
            isOneToOne: false;
            referencedRelation: "courses";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "reviews_student_id_profiles_fkey";
            columns: ["student_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: {
      // Vista agregada (sin FK real hacia `courses`): se consulta aparte y se
      // combina en la app en vez de embeberla en un select de `courses`,
      // ya que PostgREST no puede inferir relaciones sobre un GROUP BY.
      course_ratings: {
        Row: {
          course_id: string;
          average_rating: number;
          review_count: number;
        };
        Relationships: [];
      };
    };
    Functions: Record<string, never>;
    Enums: Record<string, never>;
    CompositeTypes: Record<string, never>;
  };
}
