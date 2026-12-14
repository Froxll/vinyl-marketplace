-- CreateTable
CREATE TABLE "users" (
    "id_user" SERIAL NOT NULL,
    "pseudo" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,

    CONSTRAINT "users_pkey" PRIMARY KEY ("id_user")
);

-- CreateTable
CREATE TABLE "records" (
    "id_record" SERIAL NOT NULL,
    "title" TEXT NOT NULL,
    "artist" TEXT NOT NULL,
    "genre" TEXT NOT NULL,
    "year" INTEGER,
    "condition" TEXT NOT NULL,
    "price" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL,
    "seller_id" INTEGER NOT NULL,

    CONSTRAINT "records_pkey" PRIMARY KEY ("id_record")
);

-- CreateTable
CREATE TABLE "conversations" (
    "id_conversation" SERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" INTEGER NOT NULL,
    "record_id" INTEGER NOT NULL,

    CONSTRAINT "conversations_pkey" PRIMARY KEY ("id_conversation")
);

-- CreateTable
CREATE TABLE "messages" (
    "id_message" SERIAL NOT NULL,
    "content" TEXT NOT NULL,
    "sent_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "user_id" INTEGER NOT NULL,
    "conversation_id" INTEGER NOT NULL,

    CONSTRAINT "messages_pkey" PRIMARY KEY ("id_message")
);

-- CreateTable
CREATE TABLE "offers" (
    "id_offer" SERIAL NOT NULL,
    "amount" DECIMAL(10,2) NOT NULL,
    "status" TEXT NOT NULL,
    "message_id" INTEGER NOT NULL,

    CONSTRAINT "offers_pkey" PRIMARY KEY ("id_offer")
);

-- CreateIndex
CREATE UNIQUE INDEX "users_pseudo_key" ON "users"("pseudo");

-- CreateIndex
CREATE UNIQUE INDEX "users_email_key" ON "users"("email");

-- CreateIndex
CREATE UNIQUE INDEX "offers_message_id_key" ON "offers"("message_id");

-- AddForeignKey
ALTER TABLE "records" ADD CONSTRAINT "records_seller_id_fkey" FOREIGN KEY ("seller_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "conversations" ADD CONSTRAINT "conversations_record_id_fkey" FOREIGN KEY ("record_id") REFERENCES "records"("id_record") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "users"("id_user") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "messages" ADD CONSTRAINT "messages_conversation_id_fkey" FOREIGN KEY ("conversation_id") REFERENCES "conversations"("id_conversation") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "offers" ADD CONSTRAINT "offers_message_id_fkey" FOREIGN KEY ("message_id") REFERENCES "messages"("id_message") ON DELETE RESTRICT ON UPDATE CASCADE;
